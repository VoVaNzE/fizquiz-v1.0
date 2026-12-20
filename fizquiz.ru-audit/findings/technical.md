# Technical SEO — findings

**Category score: 18/100**

## What works

- Valid HTTPS with a working certificate; HTTP is redirected to HTTPS.
- gzip compression active on HTML and hashed assets (Vary: Accept-Encoding present).
- Static assets use content-hashed filenames with long, immutable cache headers (max-age ~45 days).
- Responsive layout, correct viewport meta, no horizontal scroll, touch targets pass on mobile.
- SPA deep-link fallback works (any path serves index.html) so client-side routing does not 404 for users.

## Findings

### [Critical] Sitewide noindex, nofollow blocks the entire site from search

index.html contains <meta name="robots" content="noindex, nofollow">. It is present on the homepage and on every route (verified on /, /subjects/3, /subjects/3/topics/1). This tells Google, Yandex, Bing and AI crawlers to drop every page and follow no links. The site currently cannot appear in any search result. This looks like a leftover from the original Figma Make export template.

**Fix:** If the site is meant to be found: delete the robots meta from index.html entirely, or replace it with a route-aware rule that only noindexes utility pages (/login, /register, /profile, /profile/*, /duel/*). Redeploy, then request indexing in Yandex.Webmaster and Google Search Console. If the noindex is intentional (private beta), ignore the rest of this audit until launch.

### [High] No robots.txt

https://fizquiz.ru/robots.txt returns HTTP 200 but the body is the SPA HTML shell (Content-Type text/html), not a robots file. Crawlers get no crawl directives and no sitemap pointer.

**Fix:** Add a real /robots.txt as a static file in the web root (served before the SPA catch-all). Minimum: User-agent: * / Allow: / / Sitemap: https://fizquiz.ru/sitemap.xml . Add Host: fizquiz.ru for Yandex. Disallow /profile/ and /duel/ if you do not want those crawled.

### [High] No XML sitemap

https://fizquiz.ru/sitemap.xml soft-returns the SPA shell. There is no sitemap listing the homepage, the topics index, or the 9 topic pages, so search engines have no canonical list of URLs to crawl for a JS site where link discovery is already weak.

**Fix:** Generate a static sitemap.xml listing: / , /subjects/3 , and /subjects/3/topics/1..9 , plus /leaderboard if you want it indexed. Regenerate on deploy. Submit in Yandex.Webmaster and GSC.

### [High] Client-side rendering only — no SSR or prerendering

is_spa = true. Raw HTML is a 1114-byte shell (title/meta/root div/script) with no <noscript> and no body content. Meaningful content and headings appear only after the 888 KB bundle executes (~2.9 s in the lab renderer). Googlebot renders JS but queues it and can miss content; Yandex — the primary engine for a Russian ОГЭ audience — renders JS far less reliably; ChatGPT/Perplexity/Claude web crawlers do not execute JS at all and will index an empty page.

**Fix:** Add prerendering for the public, indexable routes (/, topics index, 9 topic pages). Options, cheapest first: (1) vite-plugin-prerender / react-snap / prerender.io to emit static HTML per route at build time; (2) migrate the public marketing + topic pages to a framework with SSR/SSG (Next.js, Astro, Remix) while keeping the app (duels/practice/profile) as a client island. Prerendered HTML must contain the real H1, body copy and per-page meta.

### [Medium] Soft 404 — unknown URLs return HTTP 200

https://fizquiz.ru/this-page-does-not-exist returns HTTP 200 with the SPA shell. Search engines treat large numbers of soft-404s as a quality/crawl-budget problem and may index junk URLs.

**Fix:** Configure the host so unknown paths return HTTP 404 (still serving the SPA shell so the client can show a friendly 404 screen) or a 410. Keep known client routes on 200.

### [Medium] No security / hardening response headers

Responses carry no Strict-Transport-Security, X-Content-Type-Options, X-Frame-Options / frame-ancestors, Referrer-Policy, or Permissions-Policy. Not a direct ranking factor but HSTS is a trust/UX signal and the others reduce clickjacking / MIME-sniffing risk on a site that handles student logins.

**Fix:** Add on the frontend host: Strict-Transport-Security: max-age=31536000; includeSubDomains; preload , X-Content-Type-Options: nosniff , Referrer-Policy: strict-origin-when-cross-origin , X-Frame-Options: SAMEORIGIN (or a CSP frame-ancestors 'self').

### [Medium] Single monolithic JS bundle, no code splitting

The homepage loads one chunk, index-*.js at 888 KB uncompressed (~260 KB gzip), plus one CSS chunk, before anything renders. react-pdf, recharts, MUI icons, dnd, embla, motion etc. are all in the initial bundle even though most routes never use them.

**Fix:** Route-level React.lazy() + Suspense for DuelRoom, TopicDetail (react-pdf), LeaderboardPage (recharts), ProfilePage. Drop unused deps (react-slick, react-responsive-masonry, @mui/material if only icons are used → swap for lucide). Target < 150 KB gzip for the initial route.

### [Low] HTTP→HTTPS uses 302, www not redirected

http://fizquiz.ru/ returns 302 Found (temporary) to the https URL; a 301 passes signals more cleanly. https://www.fizquiz.ru/ returns 200 with no redirect to the apex, creating a duplicate hostname (currently masked by the sitewide noindex).

**Fix:** Make the HTTP→HTTPS redirect a 301. Add a 301 from www.fizquiz.ru to https://fizquiz.ru (or vice-versa — pick one canonical host and enforce it).
