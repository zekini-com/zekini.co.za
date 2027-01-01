// Run: node --test tests/pulse.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { mayCount, onRequest, pulseTag } from '../functions/_middleware.js';

const env = { PULSE_API_BASE: 'https://pulse.example.test/', PULSE_WRITE_KEY: 'test-key' };

test('the tag carries the fleet defaults', () => {
  const tag = pulseTag(env);
  assert.match(tag, /"captureClickText":false,"stripFragment":true,"stripQuery":true,"writeKey":"test-key"/);
  assert.match(tag, /<script src="https:\/\/pulse\.example\.test\/pulse\.js" defer><\/script>/);
});

test('a missing key or host means no tag', () => {
  assert.equal(pulseTag({}), null);
  assert.equal(pulseTag({ ...env, PULSE_WRITE_KEY: '' }), null);
  assert.equal(pulseTag({ ...env, PULSE_API_BASE: undefined }), null);
});

test('a key cannot close the script element', () => {
  assert.ok(!pulseTag({ ...env, PULSE_WRITE_KEY: '</script><b>' }).includes('</script><b>'));
});

test('without a key the page is served untouched', async () => {
  const page = new Response('x');
  assert.equal(await onRequest({ env: {}, next: () => page, request: new Request('https://zekini.example/') }), page);
});

test('with a key, anything that is not HTML is served untouched', async () => {
  const robots = new Response('x', { headers: { 'Content-Type': 'text/plain' } });
  const request = new Request('https://zekini.example/robots.txt');
  assert.equal(await onRequest({ env, next: () => robots, request }), robots);
});

const visit = (country, headers = {}) =>
  Object.assign(new Request('https://zekini.example/', { headers }), { cf: { country } });

// Stands in for Cloudflare's HTMLRewriter, which Node does not have.
globalThis.HTMLRewriter = class {
  on(_selector, { element }) {
    element({ append: (html) => { this.html = html; } });
    return this;
  }

  transform(response) {
    return new Response(`<head>${this.html}</head>`, response);
  }
};

const serve = async (request) => {
  let asked;
  const next = (forwarded) => {
    asked = forwarded;
    return new Response('<head></head>', { headers: {
      'Cache-Control': 'public, max-age=0, must-revalidate', 'Content-Type': 'text/html; charset=utf-8', ETag: '"1"',
    } });
  };
  const response = await onRequest({ env, next, request });
  return { asked, body: await response.text(), response };
};

test('South Africa and other countries with no ask-first rule are counted', () => {
  for (const country of ['ZA', 'US', 'AU', 'NA']) assert.equal(mayCount(visit(country)), true, country);
});

test('ask-first and unknown countries are not counted', () => {
  const askFirst = ('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE '
    + 'IS LI NO AX GF GP MF MQ RE YT GB GI GG IM JE CH').split(' ');
  for (const country of [...askFirst, 'XX', 'T1', '', undefined]) assert.equal(mayCount(visit(country)), false, country);
  assert.equal(mayCount(new Request('https://zekini.example/')), false);
});

test('a visitor who said no is not counted', () => {
  assert.equal(mayCount(visit('ZA', { 'Sec-GPC': '1' })), false);
  assert.equal(mayCount(visit('ZA', { Cookie: 'pulse_opt_out=1' })), false);
  assert.equal(mayCount(visit('ZA', { Cookie: 'a=b; pulse_opt_out=1; c=d' })), false);
  assert.equal(mayCount(visit('ZA', { Cookie: 'pulse_opt_out=10; not_pulse_opt_out=1' })), true);
});

test('only a counted visitor gets the tag, and no HTML is cached for everyone', async () => {
  const counted = await serve(visit('ZA', { 'If-None-Match': '"1"' }));
  assert.match(counted.body, /pulse\.js/);
  const refused = await serve(visit('ZA', { 'If-None-Match': '"1"', 'Sec-GPC': '1' }));
  assert.doesNotMatch(refused.body, /pulse/);

  for (const { asked, response } of [counted, refused]) {
    assert.equal(asked.headers.get('If-None-Match'), null);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-cache');
    assert.equal(response.headers.get('ETag'), null);
  }
});

const read = (path) => readFileSync(new URL(`../public/${path}`, import.meta.url), 'utf8');

test('the policy names Pulse, its cookie and the retention, and every page links it', () => {
  const policy = read('privacy.html');
  for (const text of ['Pulse', 'pulse_visitor_id', '365 days', 'Global Privacy Control', 'id="no-count"', '/js/opt-out.js']) {
    assert.ok(policy.includes(text), text);
  }
  for (const page of ['index.html', 'about.html', 'privacy.html', '404.html']) {
    assert.ok(read(page).includes('href="/privacy"'), page);
  }
});

test('the opt-out button sets pulse_opt_out and removes pulse_visitor_id', () => {
  const cookies = [];
  const elements = { 'no-count': { addEventListener: (_event, click) => { elements.click = click; } }, 'no-count-done': {} };
  const document = { getElementById: (id) => elements[id], set cookie(value) { cookies.push(value); } };
  vm.runInNewContext(read('js/opt-out.js'), { document });
  elements.click();

  assert.match(cookies[0], /^pulse_opt_out=1; Max-Age=31536000; Path=\/;/);
  assert.match(cookies[1], /^pulse_visitor_id=; Max-Age=0; Path=\/;/);
  assert.match(elements['no-count-done'].textContent, /^Done/);
});
