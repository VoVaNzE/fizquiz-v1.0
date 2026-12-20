# Content Quality — findings

**Category score: 38/100**

## What works

- Clear, honest value proposition and audience ('сделан для девятиклассников, которые готовятся к ОГЭ по физике').
- Topic pages carry real substance: 151 questions per topic sourced from the official ФИПИ open bank, with answers and an autocheck trainer — genuine, hard-to-replicate content.
- Copy is in natural Russian, task-focused, no keyword stuffing.
- Product features map to real student intent (theory, practice with instant check, spaced streaks, competitive duels).

## Findings

### [High] Theory lives in PDFs, not HTML

Each topic's theory is a downloadable PDF (kinematics-*.pdf … optics-*.pdf, ~0.3–1.6 MB each) embedded via react-pdf. Search engines index PDF text weakly, cannot rank it well for 'теория {тема} ОГЭ' queries, and users on mobile get a heavy download. The single richest informational asset on the site is nearly invisible.

**Fix:** Convert the theory PDFs to real HTML sections on each topic page (headings, formulas as MathML/KaTeX, images with alt text). Keep the PDF as an optional 'скачать конспект' download. This alone turns 9 thin pages into 9 genuine ranking pages for high-intent seasonal queries.

### [High] No informational content targeting search demand

ОГЭ physics has large, predictable seasonal search volume on Yandex and Google: 'формулы для ОГЭ по физике', 'разбор задания N ОГЭ физика', 'как решать задачи на движение ОГЭ', 'ОГЭ физика 2026 изменения', per-topic theory queries. The site has zero content aimed at these — it only has app screens.

**Fix:** Add a /справочник or /блог section: one guide per ОГЭ physics topic + a formulas cheat-sheet + 'разбор варианта' posts. Each guide links to the matching topic practice page (converts informational traffic into product usage). This is the main growth lever once indexing is unblocked.

### [Medium] Homepage is thin (~150 words of body copy)

Rendered homepage body text is roughly 150 words across the hero, a 7-item feature grid, and a short 'О платформе' block. Enough to explain the product, not enough to rank for anything competitive.

**Fix:** Expand the homepage or (better) build a dedicated /подготовка-к-огэ-по-физике pillar page: what's on the ОГЭ physics exam in 2026, structure, how to prepare, how FizQuiz maps to each part, FAQ (as plain HTML, not FAQPage schema — Google retired FAQ rich results in May 2026). 800–1200 words.

### [Medium] No E-E-A-T / trust signals

No 'About' page, no author/teacher bylines, no organization details, no contact, no 'источник заданий: открытый банк ФИПИ' attribution page, no privacy policy / terms (the site takes registrations). For an education YMYL-adjacent topic, Google and Yandex both weight who-is-behind-this.

**Fix:** Add: /о-проекте (who built it, why, how tasks are selected, that answers are from ФИПИ or AI-generated-and-flagged), /контакты, /политика-конфиденциальности, /условия. Link them in the footer. Add Organization schema with foundingDate, sameAs (VK / Telegram channel).
