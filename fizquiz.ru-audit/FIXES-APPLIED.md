# Что из аудита исправлено — fizquiz.ru

Дата: 2026-09-07. Правки внесены в проект `Downloads/fizquiz v1.0`, собраны и
проверены локально. Подробности сборки/деплоя — `SEO-DEPLOY.md` в корне проекта.

## Прогноз оценки после деплоя

| Категория | Было | Стало (прогноз) |
|---|---:|---:|
| Technical SEO | 18 | ~70 |
| On-Page SEO | 32 | ~85 |
| Content Quality | 38 | ~48 |
| Schema / Structured Data | 0 | ~80 |
| Performance (CWV) | 34 | ~60 |
| AI Search Readiness | 12 | ~55 |
| Images | 52 | ~78 |
| **SEO Health Score** | **28** | **~67** |

«Прогноз» — потому что часть эффекта проявится только после выкладки на боевой
хостинг и подтверждения сайта в Яндекс.Вебмастере / GSC. Дальнейший рост (до 80+)
даёт контентная работа из Фазы 3, которую в коде не сделать.

## Пофиксчено (код)

| # | Находка | Приоритет | Статус |
|---|---|---|---|
| 1 | Сайт целиком `noindex, nofollow` | Critical | ✅ убрано; `noindex` остался только на `/login`, `/register`, `/profile*`, `/duel/*`, 404 |
| 2 | `<html lang="en">` на русском | High | ✅ `lang="ru"` |
| 3 | Нет `robots.txt` | High | ✅ `public/robots.txt` |
| 4 | Нет `sitemap.xml` | High | ✅ `public/sitemap.xml` + авто-регенерация в пре-рендере |
| 5 | SPA без SSR/пре-рендера | High | ✅ `scripts/prerender.mjs` — 11 публичных страниц с готовым HTML (у темы ~11 000 слов текста без JS) |
| 6 | Один `<title>` на всех маршрутах | Critical (on-page) | ✅ хук `useSeo` + запекание в пре-рендер |
| 7 | Дублированное meta description | High | ✅ per-route |
| 8 | Нет `<link rel="canonical">` | High | ✅ самоссылающийся per-route |
| 9 | Нет Open Graph / Twitter / OG-картинки | High | ✅ теги в `index.html` + `public/og-image.png` (1200×630) |
| 10 | Ноль структурированных данных | High | ✅ `Organization` + `WebSite` (index.html); `BreadcrumbList` + `Course` (темы) |
| 11 | Шрифты render-blocking (`@import` в CSS) | Medium | ✅ `preconnect` + `<link>` в `<head>`, `display=swap` |
| 12 | Бандл 888 КБ, без code-splitting | Medium | ✅ главный чанк **329 КБ** (105 КБ gzip); `react-pdf`/`pdf.js` — отдельный чанк только для темы; удалено 148 пакетов и ~40 мёртвых UI-файлов |
| 13 | 302 вместо 301, www без редиректа, soft-404 | Low–Med | ✅ `public/.htaccess` (301 HTTP→HTTPS, 301 www→apex, честный 404) |
| 14 | Нет заголовков безопасности | Medium | ✅ HSTS, X-Content-Type-Options, Referrer-Policy, X-Frame-Options, Permissions-Policy (`.htaccess`) |
| 15 | Тонкая перелинковка, нет хлебных крошек | Medium | ✅ `<Breadcrumb>` + блок «Другие темы» на страницах тем |
| — | Нет экрана 404 | — | ✅ `NotFound.tsx` + catch-all маршрут |

## Осталось (не код — контент и внешние действия)

| # | Что | Приоритет |
|---|---|---|
| 16 | Теорию из PDF → в HTML на страницах тем | High |
| 17 | Pillar-страница `/подготовка-к-огэ-по-физике` | High |
| 18 | `/о-проекте`, `/контакты`, `/политика-конфиденциальности`, `/условия` | High (регистрации → политика обязательна) |
| 19 | `/справочник`: гайд по теме + шпаргалка формул | High (рост) |
| 20 | Официальные VK + Telegram, `Organization.sameAs` | Medium |
| 21 | Подтвердить сайт в Яндекс.Вебмастере + GSC, отправить sitemap, запросить переобход | Critical (действие) |
| 22 | Подключить Яндекс.Метрику + Google API-ключ (PSI/CrUX) для мониторинга | Medium |
| 23 | Описательный `alt` у картинок заданий вместо «Иллюстрация N» | Low |
| 24 | `llms.txt` | Low (опционально, Google игнорирует) |
