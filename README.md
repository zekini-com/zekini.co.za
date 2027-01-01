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
│   ├── privacy.html      # /privacy: the privacy policy, with the Pulse opt-out button
│   ├── 404.html          # served for any unknown path
│   ├── _routes.json      # paths the Pages Function runs on
│   ├── _headers          # response headers: framing refused, nosniff, referrer policy
│   ├── favicon.ico       # for clients that ignore the SVG icon
│   ├── llms.txt          # machine-readable summary and page list
│   ├── llms-full.txt     # the same with page text
│   ├── robots.txt        # crawler rules
│   ├── site.webmanifest  # web app manifest (192 and 512 icons)
│   ├── sitemap.xml       # every public page: /, /about and /privacy
│   ├── css/styles.css    # styles
│   ├── js/main.js        # nav + scroll interactions
│   ├── js/opt-out.js     # the opt-out button on /privacy
│   └── assets/           # favicon and images
├── functions/_middleware.js  # Pages Function: adds the Pulse analytics tag for the visitors it may count
├── tests/                # node --test tests/pulse.test.mjs (Node 22 or later)
└── wrangler.jsonc        # Workers static-assets config (not what serves production)
```

## Local preview

Serve the `public/` folder:

```bash
php -S localhost:8000 -t public
```

Then visit http://localhost:8000

## Deploying

Production is the Cloudflare **Pages** project `zekini-co-za` (output directory `public`, no build
command). A push to `main` deploys it; any other branch gets a preview.

### Analytics (Pulse)

`functions/_middleware.js` adds the Pulse browser SDK to the HTML pages, per the fleet standard
(`docs/pulse-telemetry.md` in zekini-com/standards). It reads two variables set on the Pages project's
**production** environment only: `PULSE_API_BASE` and `PULSE_WRITE_KEY` (a secret, never committed).
Without them no tag is added, so previews and local copies send nothing. `public/_routes.json` keeps
the function off `/assets`, `/css` and `/js`.

Not every visitor gets the tag (§3a of that standard): none for the EEA, the UK with Gibraltar and the
Crown dependencies, Switzerland, an unknown country, `Sec-GPC: 1`, or the cookie `pulse_opt_out=1` that the
button on `/privacy` sets. So no HTML page may be cached for everyone. `public/privacy.html` promises
this rule and the 365 days Pulse keeps a visit: change the policy, with a new version, before either changes.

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
