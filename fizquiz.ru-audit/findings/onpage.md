# On-Page SEO — findings

**Category score: 32/100**

## What works

- Homepage <title> is descriptive and keyword-relevant: 'FizQuiz — физика в формате квиза, подготовка к ОГЭ' (58 chars).
- Homepage meta description is present, unique and compelling (~150 chars, mentions теория / занятия / дуэли).
- Each rendered route has exactly one <h1> and a sane heading outline (h1 → h2 → h3), e.g. topic page h1 = 'Кинематика'.
- URLs are clean, lowercase, hyphen-free path segments; no query-string junk.
- theme-color and apple-touch-icon are set; favicon.svg is present.

## Findings

### [Critical] One shared <title> across every route

Every route serves the homepage title 'FizQuiz — физика в формате квиза, подготовка к ОГЭ' verbatim. The Кинематика topic page (h1 'Кинематика', ~50 KB of question text) has the same title as the homepage and the login page. Title is the single strongest on-page signal; with it duplicated the topic pages could never win topic queries even if indexable.

**Fix:** Set document.title per route. Homepage: keep. Topic index: 'Все темы ОГЭ по физике — теория и задания ФИПИ | FizQuiz'. Topic page: '{Тема} — теория и {N} заданий ОГЭ по физике (ФИПИ) | FizQuiz', e.g. 'Кинематика — теория и 151 задание ОГЭ по физике (ФИПИ) | FizQuiz'. Use react-helmet-async or a small useDocumentHead hook; must also be baked into the prerendered HTML.

### [High] Meta description duplicated on every route

The homepage meta description is repeated on all routes; topic pages have no description of their own content (theory + N FIPI tasks + practice mode).

**Fix:** Per-route meta description. Topic page example: 'Кинематика для ОГЭ по физике: краткая теория, 151 задание из открытого банка ФИПИ с ответами, тренажёр с автопроверкой и выгрузка заданий в Word.'

### [High] <html lang="en"> on Russian content

index.html declares lang="en" but 100% of content is Russian. Misleads language detection, hreflang logic, screen readers, and 'translate this page' prompts.

**Fix:** Change to <html lang="ru"> in index.html. One-line fix.

### [High] No Open Graph or Twitter Card tags

Zero og:* and zero twitter:* tags. When a student shares fizquiz.ru or a topic link in Telegram, VK or WhatsApp (the main distribution channel for this kind of product), the preview shows a bare URL with no title, description or image — a big CTR / virality loss and it is free to fix.

**Fix:** Add to index.html: og:type=website, og:site_name=FizQuiz, og:locale=ru_RU, og:title, og:description, og:url, og:image (1200×630 PNG/JPG, < 300 KB), plus twitter:card=summary_large_image and twitter:title/description/image. Make og:title/description/url per-route in the prerender step.

### [High] No <link rel="canonical">

No canonical tag anywhere. With www serving 200, soft-404s returning 200, and a JS router, there is no self-referencing canonical to consolidate signals or protect against parameterized/duplicate URLs.

**Fix:** Add a self-referencing canonical to every prerendered route: <link rel="canonical" href="https://fizquiz.ru{path}">.

### [Medium] Thin, generic internal linking

Navigation links (Темы, Дуэли, Лидеры) exist but there is no contextual cross-linking between topic pages, no breadcrumb trail in the DOM, and the homepage 'features' cards link mostly to /subjects/3 rather than to specific topic content. A crawler that does execute JS still finds a shallow graph.

**Fix:** Add a visible breadcrumb (Главная → Темы → Кинематика) with BreadcrumbList JSON-LD. On each topic page add a 'Другие темы ОГЭ' block linking the other 8 topics with descriptive anchors. Link homepage feature cards to the relevant deep pages.
