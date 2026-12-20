# Full SEO Audit — fizquiz.ru

**Date:** 2026-09-07
**Business type:** EdTech / exam-prep platform — ОГЭ physics for Russian 9th-graders. Primary search market **Yandex**, secondary Google.
**Pages analysed:** homepage, topics index (`/subjects/3`), a topic page (`/subjects/3/topics/1`), `robots.txt`, `sitemap.xml`, `llms.txt`, `http://` and `www` hostnames.
**Method:** headless render (Chromium) + raw fetch diff, response-header inspection, multi-viewport screenshots, structured-data scan. PageSpeed field data was rate-limited and CrUX needs a key that isn't configured — performance notes are lab/structural.

---

## Executive summary

### SEO Health Score: **28 / 100**

| Category | Score | Weight |
|---|---:|---:|
| Technical SEO | 18 | 22% |
| Content Quality | 38 | 23% |
| On-Page SEO | 32 | 20% |
| Schema / Structured Data | 0 | 10% |
| Performance (CWV, lab) | 34 | 10% |
| AI Search Readiness | 12 | 10% |
| Images | 52 | 5% |

The product itself is solid and the recent redesign renders cleanly on mobile and desktop. The problem is that **none of it is reachable by search engines.** The score reflects "this site cannot currently rank for anything" — not "this site is badly built."

### Top 5 critical / high issues

1. **The entire site is `noindex, nofollow`.** `index.html` carries `<meta name="robots" content="noindex, nofollow">`, and because every route serves that same file, every page is blocked from Google, Yandex, Bing and AI crawlers. Almost certainly a leftover from the original Figma Make export. *Nothing else in this audit matters until this is removed.*
2. **Client-render-only SPA, no SSR/prerender.** The raw HTML is a 1,114-byte empty shell. Content, headings and per-page meta appear only after an 888 KB JS bundle executes (~2.9 s in the lab). Yandex renders JS poorly; ChatGPT/Perplexity/Claude crawlers don't render JS at all.
3. **No `robots.txt` and no `sitemap.xml`** — both URLs soft-return the SPA shell with HTTP 200.
4. **One shared `<title>` and one shared meta description on every route.** The Кинематика page (with ~50 KB of question content) has the same title as the login page. No `canonical` anywhere. `<html lang="en">` on 100% Russian content.
5. **Zero structured data and zero Open Graph / Twitter tags.** No entity signals for search or AI; link previews in Telegram/VK (the main way students share this) show a bare URL.

### Top 5 quick wins (hours, not weeks)

1. Delete the sitewide `noindex` meta (or scope it to `/login`, `/register`, `/profile`, `/duel/*`).
2. Add real static `/robots.txt` + `/sitemap.xml`.
3. `<html lang="ru">` — one line.
4. Add Open Graph + Twitter Card tags and one 1200×630 OG image.
5. Add `Organization` + `WebSite` JSON-LD to `index.html`.

---

## Technical SEO — 18/100

**Works:** valid HTTPS; HTTP redirects to HTTPS; gzip on HTML and assets; content-hashed asset filenames with 45-day immutable caching; responsive with correct viewport; SPA deep-link fallback so users never hit a client-route 404.

**Critical — sitewide `noindex, nofollow`.** Confirmed on `/`, `/subjects/3`, `/subjects/3/topics/1`. Remove it from `index.html`, or make it route-aware and keep it only on utility pages. Then verify the property in Yandex.Webmaster + GSC and request indexing.

**High — no `robots.txt`.** `https://fizquiz.ru/robots.txt` → HTTP 200 but the body is `text/html` (the SPA shell). Add a real static file before the SPA catch-all:
```
User-agent: *
Allow: /
Disallow: /profile/
Disallow: /duel/
Sitemap: https://fizquiz.ru/sitemap.xml
Host: fizquiz.ru
```

**High — no XML sitemap.** Generate a static `sitemap.xml` with the homepage, `/subjects/3`, and `/subjects/3/topics/1`…`9`. Submit it in both webmaster tools.

**High — client-side rendering only.** Add build-time prerendering for the public routes (`vite-plugin-prerender` / `react-snap`), or move the marketing + topic pages to Astro/Next SSG while keeping the app (duels, practice, profile) as a client island. Prerendered HTML must contain the real H1, body copy and per-page `<head>`.

**Medium — soft 404.** Unknown paths return HTTP 200. Configure the host to return 404 for paths outside the known route list (still serving the shell so the client can show a friendly screen).

**Medium — no security headers.** Add `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`.

**Medium — single 888 KB JS chunk, no code splitting.** `react-pdf`, `recharts`, `@mui/material`, `react-dnd`, `motion`, `canvas-confetti` all ship in the initial bundle. Route-level `React.lazy()` + drop unused deps (`react-slick`, `react-responsive-masonry`).

**Low — 302 (not 301) for HTTP→HTTPS; `www` not redirected.** Pick one canonical host and 301 to it.

---

## On-Page SEO — 32/100

**Works:** homepage title (58 chars) and meta description are good; every rendered route has exactly one `<h1>` and a clean h1→h2→h3 outline; URLs are clean.

**Critical — one shared `<title>` across all routes.** Every page = `FizQuiz — физика в формате квиза, подготовка к ОГЭ`. Set `document.title` per route (`react-helmet-async` or a `useDocumentHead` hook), baked into the prerender:
- Topic: `Кинематика — теория и 151 задание ОГЭ по физике (ФИПИ) | FizQuiz`
- Topics index: `Все темы ОГЭ по физике — теория и задания ФИПИ | FizQuiz`

**High — meta description duplicated everywhere.** Give topic pages their own (theory + N ФИПИ tasks + trainer + Word export).

**High — `<html lang="en">` on Russian content.** Change to `ru`.

**High — no Open Graph / Twitter Card tags.** Free virality loss — students share topic links in Telegram/VK and get a bare URL. Add `og:type/site_name/locale/title/description/url/image` + `twitter:card=summary_large_image`.

**High — no `canonical`.** Add a self-referencing `<link rel="canonical">` to every prerendered route.

**Medium — thin internal linking.** No breadcrumb in the DOM, no topic↔topic cross-links, feature cards point at `/subjects/3` rather than specific topics.

---

## Content Quality — 38/100

**Works:** honest, audience-specific value proposition; topic pages carry real substance — 151 questions per topic from the **official ФИПИ open bank** with answers and an autocheck trainer, which is genuinely hard to replicate; natural Russian copy, no stuffing.

**High — theory is trapped in PDFs.** Each topic's theory is a 0.3–1.6 MB PDF embedded via `react-pdf`. PDFs rank weakly and download slowly on mobile. Convert theory to HTML sections (KaTeX for formulas, WebP figures with alt); keep the PDF as an optional "скачать конспект". This turns 9 thin pages into 9 real ranking pages for seasonal `теория {тема} ОГЭ` queries.

**High — no informational content for search demand.** ОГЭ physics has large, predictable seasonal volume (`формулы для ОГЭ по физике`, `разбор задания N`, `ОГЭ физика 2026 изменения`, per-topic theory). The site has zero content aimed at it. Add a `/справочник` — one guide per topic + a formulas cheat-sheet — each linking to its practice page. This is the main growth lever once indexing is unblocked.

**Medium — homepage is ~150 words.** Enough to explain the product, not to rank. Build a `/подготовка-к-огэ-по-физике` pillar page (800–1200 words): exam structure 2026, how to prepare, how FizQuiz maps to each part, plain-HTML FAQ (not `FAQPage` schema — Google retired FAQ rich results in May 2026).

**Medium — no E-E-A-T / trust pages.** No About, no contact, no privacy policy / terms (and the site takes registrations). Add `/о-проекте`, `/контакты`, `/политика-конфиденциальности`, `/условия`; footer-link them.

---

## Schema / Structured Data — 0/100

**Nothing on any page.** Add JSON-LD:
- `Organization` + `WebSite` (with `SearchAction`) on all pages via `index.html`.
- `Course` per topic page (`name`, `description`, `provider`, `about`, `educationalLevel: "ОГЭ, 9 класс"`, `inLanguage: "ru"`).
- `BreadcrumbList` per deep page.

Do **not** add `FAQPage` (no SERP feature since May 2026) or `HowTo` (deprecated 2023). Validate with the Rich Results Test.

---

## Performance (Core Web Vitals) — 34/100 (lab / structural)

**Field data unavailable** — PSI rate-limited, CrUX key not configured. Connect a Google API key or open Yandex.Metrica's Web Vitals report for real numbers.

**High — LCP is gated behind full JS execution.** 100% client render → the hero H1 (LCP element) can't paint until the ~260 KB-gzip bundle downloads, parses and hydrates — ~2.9 s in the lab on a fast connection, comfortably over the 2.5 s "good" threshold on mid-range Android + mobile data. Prerendering the public routes makes LCP a text paint near FCP.

**Medium — render-blocking fonts.** Space Grotesk + Inter load via `@import url(fonts.googleapis.com…)` inside the CSS bundle — serialized and render-blocking, no `preconnect` to `fonts.gstatic.com`, no `font-display`. Move to `<link rel="preconnect">` + `<link rel="stylesheet">` in `<head>` (or self-host via `@fontsource`), add `&display=swap`, preload the woff2 used above the fold.

**Medium — heavy libs in the critical path.** `recharts`, `react-pdf` + pdf.js worker, `@mui/material`, `motion` are all bundled initially. Lazy-load per route.

**Likely OK:** CLS (fixed hero, no late banners), INP (light interactions).

---

## AI Search Readiness (GEO) — 12/100

**High — the site is uncitable by AI engines.** AI Overviews won't cite `noindex` pages. ChatGPT / Perplexity / Claude crawlers don't run JS — they fetch the 1.1 KB shell and see title + meta only. Fix = same as Technical (remove `noindex`, prerender). Then add self-contained quotable passages (definition sentences, short lists) to topic + pillar pages.

**Medium — no entity/brand signals.** New domain, no `Organization` schema, no `sameAs` to a VK group or Telegram channel, no external mentions. Create official VK + Telegram, add `sameAs`, get listed in 1–2 ru education catalogues.

**Low — no `llms.txt`.** Ignored by Google, not a ranking factor. Optional.

---

## Images — 52/100

**Works:** `favicon.svg` + `apple-touch-icon` + `theme-color`; ФИПИ task illustrations have `alt` (generic but present); typographic design means no heavy hero image to optimise.

**High — no `og:image`.** One 1200×630 branded image fixes social/messenger previews (also listed under On-Page).

**Medium — theory figures locked in PDFs** → invisible to Yandex/Google image search. Fixed when theory becomes HTML.

**Low — generic `alt="Иллюстрация N"`.** Use the task caption where the JSON has one.

---

## What to do next

See `ACTION-PLAN.md` for the sequenced plan. The one-line version: **Phase 1 (remove `noindex` + add robots/sitemap + fix redirects) is a single deploy and unblocks everything else.** Without it, Phases 2–4 have zero SEO value.
