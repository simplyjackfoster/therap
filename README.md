# Teresa R. Foster, L.C.S.W. — Counseling & Coaching

A responsive, accessibility-first marketing site for Teresa R. Foster’s counseling and coaching practice in Bloomington, Indiana.

## Editing content safely

- **Global content** lives in static HTML files at the project root (e.g., `index.html`, `counseling.html`). Each page reuses the same header/footer structure for consistency.
- Update copy within the existing semantic structure (headings, paragraphs, lists) to preserve accessibility and SEO.
- All styles are in `css/site.css`, with colours, type and spacing at the top. Phones follow the visitor's light or dark setting; computers and tablets always get the light site. The dark colours are a second list just below the first, so give new styles a named colour instead of a fixed one. Page sections use its shared pieces (`split`, `steps`, `facts`, `offers`, `doc`, `invite`).
- The header and footer are repeated in every HTML file. Change them in all 16 together, `404.html` included.
- `404.html` is what visitors see for a missing address. It can appear at any depth, so its links and files start with `/`. Keep it out of `sitemap.xml`.
- When adding imagery, place optimized assets in `img/` and include descriptive `alt` text. Prefer WebP/AVIF; include JPEG fallbacks if necessary.
- Licensure details and NAP (name, address, phone) appear in the footer and JSON-LD. Update all instances together to keep Google Business Profile data in sync.

## Analytics & schema

- Google Analytics 4 loads when `data-analytics-id` on `<html>` or `<body>` is replaced with the production GA property (e.g., `G-XXXXXXXX`).
- CTA clicks (`book_consult_click`), contact form use (`contact_submit`, which means the visitor's email app was opened, not that a message was sent), and portal visits emit GA4 events.
- The business record for search engines is the JSON-LD block in the `<head>` of every page except `404.html`. Change it in all 15 together.

### Setting up Google Analytics 4

1. In Google Analytics, create (or confirm) the GA4 property and web data stream, then copy the Measurement ID (Admin → Data streams → Web → Measurement ID).
2. On each root-level HTML page (e.g., `index.html`, `counseling.html`), set the `data-analytics-id` attribute on the `<html>` tag to your Measurement ID (format: `G-XXXXXXXXXX`). This site already uses `G-SGB80BEZT4`.
3. You do **not** need to paste the full GA snippet into the HTML because `js/main.js` loads `gtag.js` and calls `gtag('config', <Measurement ID>)` automatically based on the attribute.
4. In the GA UI, turn on **Enhanced measurement** for page views. Mark `book_consult_click`, `contact_submit`, and `cta_variant_impression` as **Conversions** once data flows so they appear in the main reports.
5. Deploy the site, then verify in Google Analytics → Reports → Realtime that `page_view` and the custom events are arriving from your visits.

## Client portal configuration

- Every "Client portal" link opens the portal itself, in a new tab. The address is in each of those links and in `data-portal-url` on `<body>`. To change it, find and replace it in every HTML file (inside a link, `&` is written `&amp;`).
- `intake.html` is no longer linked from the site. It still works for old bookmarks and search results, and its button opens the portal.
- On `contact.html`, set `data-contact-endpoint` to a mailto link or secure form endpoint. The default opens a ready-to-send message to `tfosterlcsw@gmail.com` in the visitor's email app and reminds them not to include PHI. Nothing is sent until they press Send there.

## Script

`js/main.js` is plain JavaScript with no build step. `// @ts-check` at the top makes editors such as VS Code flag type mistakes. To check it from a terminal:

```bash
npx --package typescript tsc --allowJs --checkJs --noEmit --target es2022 --lib dom,dom.iterable,es2022 js/main.js
```

## Performance & QA

- Lighthouse CI runs in GitHub Actions (`.github/workflows/performance.yml`) against `/`, `/counseling.html`, and `/coaching.html` with mobile emulation. Performance must stay ≥0.90 and accessibility at 1.00.
- Baseline results live in `docs/perf/baseline/`. Update the table and saved reports after significant changes.
- Accessibility audits are logged in `docs/a11y/`. Re-run axe DevTools whenever new UI is introduced.

## Local development

Serve the site with any static file server, for example:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in a browser.

## Keeping SEO assets current

- Update `sitemap.xml` and `robots.txt` when adding or removing pages.
- Ensure page-specific `<title>` and meta descriptions reflect current offerings.
- Maintain the `docs/` reports for transparency with compliance partners.
