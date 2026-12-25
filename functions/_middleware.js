// ZST-1595: puts the Pulse browser SDK (standards docs/pulse-telemetry.md) into
// the raw HTML of every page. The key is a Pages production variable, never in
// this repo; without it (previews, local) every page is served untouched.

export function pulseTag(env) {
  const base = (env.PULSE_API_BASE ?? '').trim().replace(/\/+$/, '');
  const writeKey = (env.PULSE_WRITE_KEY ?? '').trim();
  if (!base || !writeKey) return null;

  const config = JSON.stringify({ apiBase: base, captureClickText: false, stripQuery: true, writeKey })
    .replace(/</g, '\\u003c');

  return `<script>window.pulseConfig = ${config};</script>\n<script src="${encodeURI(base)}/pulse.js" defer></script>\n`;
}

export async function onRequest({ env, next, request }) {
  const tag = pulseTag(env);
  if (!tag) return next();

  // A 304 would keep a browser on a copy it cached before the tag existed.
  const headers = new Headers(request.headers);
  headers.delete('If-None-Match');
  headers.delete('If-Modified-Since');

  const response = await next(new Request(request, { headers }));
  if (!(response.headers.get('Content-Type') ?? '').startsWith('text/html')) return response;

  const page = new HTMLRewriter()
    .on('head', { element: (head) => head.append(tag, { html: true }) })
    .transform(response);
  const tagged = new Response(page.body, page);
  tagged.headers.delete('ETag');

  return tagged;
}
