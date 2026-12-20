# Action Plan — fizquiz.ru

Ordered by dependency, not just severity. **Phase 1 is one deploy and everything else depends on it.**
Each item: **THINK** (why it matters) · **CHECK** (how you'll know it worked) · **WATCH** (leading indicator, no re-audit needed).

---

## ⚠️ Before you start — confirm one thing

Is `noindex` on purpose? If fizquiz.ru is a **private beta** and you don't want it found yet, stop here — the audit is premature. Everything below assumes you want the site in Yandex and Google.

---

## Phase 1 — Unblock indexing · *same-day deploy*

### 1. Remove the sitewide `noindex, nofollow`
- **THINK:** `index.html` has `<meta name="robots" content="noindex, nofollow">`; it's on every route because every route is that file. This single tag makes the whole site invisible to search.
- **DO:** delete the line from `index.html`. If you want utility pages hidden, add `<meta name="robots" content="noindex">` only on `/login`, `/register`, `/profile`, `/profile/*`, `/duel/*` via the per-route head logic from Phase 2.
- **CHECK:** `curl -s https://fizquiz.ru/ | grep -i robots` returns nothing (or only on utility routes after prerender).
- **WATCH:** Yandex.Webmaster → «Индексирование → Страницы в поиске» starts climbing above 0 within 2–4 weeks.

### 2. `<html lang="ru">`
- **THINK:** currently `lang="en"` on 100% Russian content — wrong for language detection, hreflang, accessibility.
- **DO:** one-character edit in `index.html`.
- **CHECK:** view-source shows `<html lang="ru">`.

### 3. Real `/robots.txt`
- **DO:** static file in the web root, served before the SPA catch-all:
  ```
  User-agent: *
  Allow: /
  Disallow: /profile/
  Disallow: /duel/
  Sitemap: https://fizquiz.ru/sitemap.xml
  Host: fizquiz.ru
  ```
- **CHECK:** `curl -sI https://fizquiz.ru/robots.txt` → `Content-Type: text/plain`.

### 4. Real `/sitemap.xml`
- **DO:** static file with `/`, `/subjects/3`, `/subjects/3/topics/1`…`9` (add `<lastmod>`). Regenerate on deploy.
- **CHECK:** opens as XML; submitted in Yandex.Webmaster + GSC.
- **WATCH:** GSC → Sitemaps → "Discovered URLs" = 11.

### 5. Fix redirects
- **DO:** HTTP→HTTPS as **301** (not 302); 301 `www.fizquiz.ru` → `https://fizquiz.ru`.
- **CHECK:** `curl -sI http://fizquiz.ru` → `301`; `curl -sI https://www.fizquiz.ru` → `301 → https://fizquiz.ru`.

### 6. Real 404 for unknown paths
- **DO:** host returns HTTP 404 for paths not in the known route list (still serving the shell so the client shows a friendly 404).
- **CHECK:** `curl -sI https://fizquiz.ru/nonsense-xyz` → `404`.

### 7. Verify in webmaster tools
- **DO:** add & verify fizquiz.ru in **Yandex.Webmaster** (priority — it's the ОГЭ audience's engine) and **Google Search Console**. Submit the sitemap. Request indexing of the homepage + a couple of topic pages.
- **WATCH:** first impressions appear in Yandex.Webmaster → «Запросы» within ~3–6 weeks.

---

## Phase 2 — Make it renderable & on-page-correct · *week 1–2*

### 8. Prerender the public routes
- **THINK:** crawlers (esp. Yandex) and AI engines see a 1.1 KB empty shell today. Prerendering emits static HTML per route with the real H1 + copy + meta.
- **DO:** add `vite-plugin-prerender` / `react-snap` for `/`, `/subjects/3`, and the 9 topic pages. Keep `/duel`, `/practice`, `/profile`, `/leaderboard` client-only. (Bigger option: move public pages to Astro/Next SSG.)
- **CHECK:** `curl -s https://fizquiz.ru/subjects/3/topics/1 | grep -c "Кинематика"` ≥ 1 **without** running JS.
- **WATCH:** GSC URL Inspection → "Crawled page" HTML contains the topic content.

### 9. Per-route `<title>` + meta description
- **DO:** `react-helmet-async` or a `useDocumentHead(path)` hook, baked into the prerender. Titles:
  - `/` — keep current.
  - `/subjects/3` — `Все темы ОГЭ по физике — теория и задания ФИПИ | FizQuiz`
  - topic — `{Тема} — теория и {N} заданий ОГЭ по физике (ФИПИ) | FizQuiz`
- **CHECK:** each URL's view-source has a distinct `<title>` and `<meta name="description">`.
- **WATCH:** GSC → Performance → CTR per page; low-CTR pages = rewrite the description.

### 10. Self-referencing `<link rel="canonical">` per route.
- **CHECK:** view-source of each route has `<link rel="canonical" href="https://fizquiz.ru{path}">`.

### 11. Open Graph + Twitter Card + OG image
- **DO:** `og:type/site_name/locale=ru_RU/title/description/url/image` + `twitter:card=summary_large_image`; per-route values in the prerender. Create one 1200×630 branded image (logo + «Подготовка к ОГЭ по физике» + graph-paper motif), < 300 KB.
- **CHECK:** paste a topic URL into Telegram — preview shows title + description + image.

### 12. Structured data
- **DO:** `Organization` + `WebSite` in `index.html`; `Course` + `BreadcrumbList` on topic pages (in the prerendered HTML). No `FAQPage`, no `HowTo`.
- **CHECK:** Rich Results Test → 0 errors on homepage + a topic page.

### 13. Code-split + font fix
- **DO:** `React.lazy()` for `DuelRoom`, `TopicDetail`, `LeaderboardPage`, `ProfilePage`; drop `react-slick` / `react-responsive-masonry`; move fonts to `<link rel="preconnect">` + stylesheet in `<head>` with `&display=swap`.
- **CHECK:** initial JS for `/` < 150 KB gzip (build output); WebPageTest / Lighthouse LCP < 2.5 s mobile.
- **WATCH:** CrUX / Yandex.Metrica LCP p75.

---

## Phase 3 — Content that can rank · *weeks 3–6*

### 14. Convert theory PDFs → HTML on each topic page
- **THINK:** the theory is the strongest asset and it's invisible in a PDF. HTML theory + the ФИПИ task list makes each of the 9 topic pages a real answer to `теория {тема} ОГЭ`.
- **DO:** HTML sections, KaTeX formulas, WebP figures with descriptive alt. Keep PDF as optional download.
- **WATCH:** Yandex.Webmaster impressions for `[тема] огэ` queries.

### 15. Pillar page `/подготовка-к-огэ-по-физике`
- **DO:** 800–1200 words — exam structure 2026, prep plan, how FizQuiz maps to each part, plain-HTML FAQ. Internal-link to all 9 topic pages.

### 16. Trust pages
- **DO:** `/о-проекте`, `/контакты`, `/политика-конфиденциальности`, `/условия`; footer links. `/о-проекте` explains task sourcing (ФИПИ open bank; AI-generated answers are flagged).

### 17. Breadcrumbs + topic cross-links
- **DO:** visible breadcrumb (Главная → Темы → {Тема}) + a «Другие темы» block on each topic page.

### 18. `/справочник` — informational content
- **DO:** one guide per topic + a formulas cheat-sheet; each links to its practice page. This converts search traffic into product usage.

---

## Phase 4 — Authority & monitoring · *ongoing*

- **VK + Telegram** official presence; `Organization.sameAs`; list in 1–2 ru education catalogues.
- Connect **Google API key** (PSI + CrUX) and **Yandex.Metrica**; review Web Vitals + indexation weekly.
- Track `огэ физика {тема}` and pillar queries in both webmaster tools; iterate low-CTR titles/descriptions.
- Re-run `/seo audit fizquiz.ru` after Phase 2 ships to re-score; run `/seo drift baseline fizquiz.ru` so future deploys are auto-checked.

---

## Priority table

| # | Item | Priority | Effort | Blocks |
|---|---|---|---|---|
| 1 | Remove `noindex` | Critical | 5 min | everything |
| 3–4 | robots.txt + sitemap.xml | High | 1–2 h | discovery |
| 8 | Prerender public routes | High | 1–3 d | 9, 10, 11, 12, GEO |
| 9 | Per-route title/description | Critical (on-page) | 0.5–1 d | topic ranking |
| 2 | `lang="ru"` | High | 1 min | — |
| 11 | OG tags + image | High | 2–4 h | sharing CTR |
| 12 | Schema | High | 0.5 d | rich results, entity |
| 14 | Theory → HTML | High | 3–5 d | topic-page value |
| 5–6 | 301s + real 404 | Low–Med | 1–2 h | — |
| 7 | Security headers | Medium | 30 min | — |
| 13 | Code-split + fonts | Medium | 1–2 d | LCP |
| 15–18 | Content | High (growth) | ongoing | traffic |
