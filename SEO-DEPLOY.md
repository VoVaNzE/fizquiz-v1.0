# SEO — что изменено и как деплоить

Сделано по итогам аудита `fizquiz.ru-audit/`. Ниже — что поменялось в коде,
как собирать и выкладывать, и что доделать руками (контент + вебмастер-панели).

---

## Что исправлено в коде

| Проблема из аудита | Фикс |
|---|---|
| Весь сайт `noindex, nofollow` | Убрано из `index.html`. `noindex` теперь только на служебных экранах (`/login`, `/register`, `/profile`, `/profile/*`, `/duel/*`, 404) — через хук `useSeo`. |
| `<html lang="en">` на русском | `lang="ru"` |
| Нет `robots.txt` | `public/robots.txt` (статический) |
| Нет `sitemap.xml` | `public/sitemap.xml` + авто-регенерация в пре-рендере (`scripts/prerender.mjs`) |
| Нет 301 / www не редиректится / soft-404 | `public/.htaccess`: 301 на `https://fizquiz.ru`, честный 404, заголовки безопасности + кэша |
| SPA без SSR — краулеры видят пустую оболочку | **Пре-рендер** публичных маршрутов (`/`, `/subjects/3`, 9 тем) → готовый HTML с H1, текстом (у темы ~11 000 слов) и per-route `<head>` |
| Один `<title>` на всех страницах | `useSeo()` ставит per-route `<title>`, `description`, `canonical`, OG/Twitter; те же значения запекаются в пре-рендер |
| Нет canonical | Самоссылающийся `<link rel="canonical">` на каждом маршруте |
| Нет Open Graph / Twitter / OG-картинки | Базовые теги в `index.html` + `public/og-image.png` (1200×630, генерится пре-рендером) |
| Нет структурированных данных | `Organization` + `WebSite` в `index.html`; `BreadcrumbList` + `Course` на страницах тем |
| Шрифты render-blocking (`@import` в CSS) | `preconnect` + `<link>` в `<head>`, `display=swap`; `@import` из `fonts.css` убран |
| Бандл 888 КБ, без code-splitting | `react-router` lazy: главный чанк **329 КБ** (было 888), `react-pdf`/`pdf.js` грузятся только на странице темы. Удалено 148 неиспользуемых пакетов и ~40 мёртвых UI-компонентов. |
| Тонкая перелинковка, нет хлебных крошек | `<Breadcrumb>` + блок «Другие темы» на каждой странице темы |

Новые/изменённые файлы: `index.html`, `src/styles/fonts.css`, `src/app/lib/seo.ts`,
`src/app/routes.tsx`, `src/app/components/NotFound.tsx`, `scripts/prerender.mjs`,
`public/{robots.txt,sitemap.xml,.htaccess,og-image.png}`, `package.json`,
+ `useSeo()` во всех страничных компонентах, хлебные крошки в `TopicDetail.tsx`.

---

## Сборка

```bash
npm install
npx playwright install chromium   # один раз — нужно для пре-рендера
npm run build:seo
```

- `npm run build:seo` = `vite build` + `node scripts/prerender.mjs`. В `dist/` появятся:
  `index.html`, `subjects/3/index.html`, `subjects/3/topics/1..9/index.html`,
  `robots.txt`, `sitemap.xml`, `.htaccess`, `og-image.png`.
- `npm run build` = только `vite build` (без пре-рендера) — фолбэк, если Chromium
  не ставится. **Для SEO нужен именно `build:seo`.**
- Если при пре-рендере `spawn UNKNOWN` / Chromium не запускается — это Windows
  Defender блокирует свежескачанный бинарь. Добавьте папку
  `%LOCALAPPDATA%\ms-playwright` в исключения Defender и повторите
  `npx playwright install chromium`.

---

## Деплой на хостинг fizquiz.ru

1. `npm run build:seo`
2. Загрузить **всё содержимое `dist/`** в корень сайта, с заменой (через панель — как обычно).
   Проверить, что залились скрытый `.htaccess`, `robots.txt`, `sitemap.xml`, папка `subjects/`.
3. Проверки после деплоя:
   ```
   curl -s https://fizquiz.ru/ | grep -i robots            # → должно быть НЕ noindex (или пусто)
   curl -sI https://fizquiz.ru/robots.txt                   # → Content-Type: text/plain
   curl -s https://fizquiz.ru/subjects/3/topics/1 | grep -o '<title>[^<]*'   # → "Кинематика — …"
   curl -sI http://fizquiz.ru/                              # → 301 → https://fizquiz.ru/
   curl -sI https://www.fizquiz.ru/                         # → 301 → https://fizquiz.ru/
   curl -sI https://fizquiz.ru/несуществует-xyz             # → 404
   ```
4. Вставить `https://fizquiz.ru/subjects/3/topics/1` в Telegram — должно показать заголовок,
   описание и картинку.

### Если хостинг на nginx (не Apache)

`.htaccess` не сработает. Эквивалент в конфиге сайта:

```nginx
server {
  listen 443 ssl;
  server_name fizquiz.ru;
  root /var/www/fizquiz;
  index index.html;

  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
  add_header X-Content-Type-Options "nosniff" always;
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;
  add_header X-Frame-Options "SAMEORIGIN" always;

  location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
  location ~* \.(js|css|woff2?|png|svg|pdf)$ { expires 1y; add_header Cache-Control "public, immutable"; }

  # пре-рендеренная страница /путь → /путь/index.html; иначе SPA-оболочка; иначе 404
  location / {
    try_files $uri $uri/ $uri/index.html /index.html;
  }
  error_page 404 /index.html;
}
server { listen 80; server_name fizquiz.ru www.fizquiz.ru; return 301 https://fizquiz.ru$request_uri; }
server { listen 443 ssl; server_name www.fizquiz.ru; return 301 https://fizquiz.ru$request_uri; }
```

---

## Доделать руками (не код)

### Сразу после деплоя
1. **Яндекс.Вебмастер** (приоритет — аудитория ОГЭ в Яндексе): добавить и подтвердить
   `fizquiz.ru`, отправить `sitemap.xml`, в «Переобход страниц» отправить главную и
   2–3 темы.
2. **Google Search Console**: то же самое.
3. Проверить главную и страницу темы в Rich Results Test — 0 ошибок.

### Контент (главный рычаг роста, недели)
4. **Теорию из PDF — в HTML** на страницах тем (формулы KaTeX, картинки WebP с alt).
   PDF оставить как «скачать конспект». 9 тонких страниц → 9 ранжируемых.
5. **Pillar-страница** `/подготовка-к-огэ-по-физике` (800–1200 слов: структура ОГЭ-2026,
   план подготовки, как FizQuiz закрывает каждую часть, FAQ обычным HTML).
6. **Страницы доверия**: `/о-проекте` (кто, зачем, источник заданий — открытый банк
   ФИПИ; ответы, сгенерированные ИИ, помечены), `/контакты`, `/политика-конфиденциальности`,
   `/условия` — со ссылками в футере. Политика/условия обязательны — сайт собирает регистрации.
7. **`/справочник`**: гайд по каждой теме + шпаргалка с формулами, каждый со ссылкой на
   тренажёр темы.

### Авторитет и мониторинг
8. Создать официальные VK + Telegram, добавить в `Organization.sameAs` в `index.html`.
9. Подключить Яндекс.Метрику (там есть отчёт по Web Vitals) и Google API-ключ (PSI + CrUX).
10. Через 2–3 недели проверить индексацию в обеих панелях; после правок пере-прогнать
    `/seo audit fizquiz.ru`.
