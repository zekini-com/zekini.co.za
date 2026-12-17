# zekini.co.za

Marketing website for **Zekini CC** — a South African software studio building
production-grade Laravel applications.

## Stack

Static site — plain HTML, CSS and vanilla JS. No build step required.

```
zekini.co.za/
├── public/               # deployed static assets
│   ├── index.html        # single-page marketing site
│   ├── about.html        # /about: who the studio is (served without the extension)
│   ├── 404.html          # served for any unknown path
│   ├── _headers          # response headers: framing refused, nosniff, referrer policy
│   ├── favicon.ico       # for clients that ignore the SVG icon
│   ├── llms.txt          # machine-readable summary and page list
│   ├── llms-full.txt     # the same with page text
│   ├── robots.txt        # crawler rules
│   ├── site.webmanifest  # web app manifest (192 and 512 icons)
│   ├── sitemap.xml       # every public page: / and /about
│   ├── css/styles.css    # styles
│   ├── js/main.js        # nav + scroll interactions
│   └── assets/           # favicon and images
└── wrangler.jsonc        # Cloudflare Workers static-assets config
```

## Local preview

Serve the `public/` folder:

```bash
php -S localhost:8000 -t public
```

Then visit http://localhost:8000

## Deploying to Cloudflare Workers

The site deploys as a Cloudflare Workers static-assets project. `wrangler.jsonc`
points the `assets.directory` at `public/`, so no build step is needed.

In the Cloudflare Workers & Pages build settings for this repo:

- **Build command:** _None_
- **Deploy command:** `npx wrangler deploy`
- **Root directory:** `/`

`wrangler deploy` reads `wrangler.jsonc` and uploads everything under `public/`.
Deploy locally the same way with `npx wrangler deploy`.

### Unknown paths

`assets.not_found_handling` is set to `404-page`, so anything with no matching
asset is served `public/404.html` with a **404** status. Before that was set,
every unknown path returned **200** with the whole homepage — a soft 404, which
gives a crawler infinitely many URLs serving identical content and makes a
broken inbound link look like it works. Keep it declared in `wrangler.jsonc`
rather than in the Cloudflare dashboard, so the behaviour is readable here.

### Adding a public page

A new page goes in `public/sitemap.xml`, `public/llms.txt` and `public/llms-full.txt` in the same
change, and `public/404.html`'s list of pages is updated. When the work list on the home page
changes, `public/llms-full.txt` changes with it. Each page has its own title, description, absolute canonical and Open Graph and Twitter tags.
Fleet QA's `site` pass (SE-04, SE-06, SE-07) fails when any of them is missing.

## Contact

Contact is WhatsApp-only — a `wa.me/27762799254` link with a pre-filled message,
plus a floating WhatsApp button on every page. No form backend and no email
address in the page source, so there's nothing to spam or harvest. To change the
number, edit the `wa.me/…` links in `public/index.html`.
