// Run: node --test tests/pulse.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest, pulseTag } from '../functions/_middleware.js';

const env = { PULSE_API_BASE: 'https://pulse.example.test/', PULSE_WRITE_KEY: 'test-key' };

test('the tag carries the fleet defaults', () => {
  const tag = pulseTag(env);
  assert.match(tag, /"captureClickText":false,"stripQuery":true,"writeKey":"test-key"/);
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
