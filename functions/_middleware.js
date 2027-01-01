// ZST-1595: puts the Pulse browser SDK (standards docs/pulse-telemetry.md) into
// the raw HTML, for the visitors Pulse may count (ZST-1746). The key is a Pages production variable, never in
// this repo; without it (previews, local) every page is served untouched.

// Where a visitor must agree before a cookie like Pulse's is set, and we do not ask. The list is PulseVisitor's in
// zekini/step-counts: the EEA with its territories, the UK with Gibraltar and the Crown dependencies, Switzerland.
const ASK_FIRST = new Set((
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE ' +
  'IS LI NO AX GF GP MF MQ RE YT GB GI GG IM JE CH'
).split(' '));

// public/privacy.html promises exactly this rule.
export function mayCount(request) {
  const country = request.cf?.country ?? '';

  return /^[A-Z]{2}$/.test(country) && country !== 'XX' && !ASK_FIRST.has(country)
    && request.headers.get('Sec-GPC') !== '1'
    && !/(?:^|;)\s*pulse_opt_out=1\s*(?:;|$)/.test(request.headers.get('Cookie') ?? '');
}

export function pulseTag(env) {
  const base = (env.PULSE_API_BASE ?? '').trim().replace(/\/+$/, '');
  const writeKey = (env.PULSE_WRITE_KEY ?? '').trim();
  if (!base || !writeKey) return null;

  const config = JSON.stringify({ apiBase: base, captureClickText: false, stripFragment: true, stripQuery: true, writeKey })
    .replace(/</g, '\\u003c');

  return `<script>window.pulseConfig = ${config};</script>\n<script src="${encodeURI(base)}/pulse.js" defer></script>\n`;
}

export async function onRequest({ env, next, request }) {
  const tag = pulseTag(env);
  if (!tag) return next();

  // A 304 would keep a browser on a copy made for an earlier answer of mayCount.
  const headers = new Headers(request.headers);
  headers.delete('If-None-Match');
  headers.delete('If-Modified-Since');

  const response = await next(new Request(request, { headers }));
  if (!(response.headers.get('Content-Type') ?? '').startsWith('text/html')) return response;

  const page = mayCount(request)
    ? new HTMLRewriter().on('head', { element: (head) => head.append(tag, { html: true }) }).transform(response)
    : response;
  const served = new Response(page.body, page);
  served.headers.delete('ETag');
  // The page differs per visitor, so no shared cache may keep it.
  served.headers.set('Cache-Control', 'private, no-cache');

  return served;
}
