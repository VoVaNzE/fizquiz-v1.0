# Images — findings

**Category score: 52/100**

## What works

- favicon.svg (crisp, on-brand) plus apple-touch-icon and theme-color are set.
- FIPI task illustrations use <img> with an alt attribute (generic 'Иллюстрация N', but present).
- The design is typographic — no oversized decorative hero image to optimise.

## Findings

### [High] No Open Graph / social share image

No og:image. Shared links render with no thumbnail. (Duplicate of the OG finding under On-Page — fixing there fixes this.)

**Fix:** Create one 1200×630 branded OG image (logo + 'Подготовка к ОГЭ по физике' + graph-paper motif). Add a per-topic variant later.

### [Medium] Theory images are locked inside PDFs

Diagrams and formula figures in the theory PDFs are not on any HTML page, so they cannot appear in Yandex/Google image search or be used as content.

**Fix:** Covered by the 'theory as HTML' content fix — extract figures as web images (WebP/AVIF, responsive srcset, descriptive alt) when converting theory to HTML.

### [Low] Generic alt text on task illustrations

Task images are alt='Иллюстрация 1' etc. — present (good for a11y baseline) but not descriptive.

**Fix:** Where the task JSON has a caption or the question references the figure, use it: alt='График зависимости координаты от времени для задания по кинематике'. Low effort per image only if automatable from existing data.
