# AI Search Readiness (GEO) — findings

**Category score: 12/100**

## What works

- Content, once rendered, is well-structured (clear H1/H2/H3, plain-language explanation of the product and the exam).

## Findings

### [High] noindex + JS-only rendering makes the site uncitable by AI engines

Google AI Overviews will not cite noindexed pages. ChatGPT (OAI-SearchBot), Perplexity (PerplexityBot) and Claude (ClaudeBot) crawlers do not execute JavaScript — they fetch the 1.1 KB shell and get title + meta only, no body. There is nothing for an LLM to quote about FizQuiz, the ОГЭ physics topics, or the ФИПИ task bank.

**Fix:** Same fix as Technical: remove noindex, prerender public routes so answer engines get real HTML. Then add self-contained, quotable passages (definition-style sentences, short lists) to the topic and pillar pages.

### [Medium] No entity / brand signals

New domain, no Organization schema, no sameAs links to a VK group or Telegram channel, no mentions elsewhere. AI and classic search have no way to build a 'FizQuiz' entity.

**Fix:** Create and cross-link official VK and Telegram presences, add Organization sameAs, get the project listed in 1–2 ru education directories / catalogues, and (later) earn a mention from a teacher blog or a school VK page.

### [Low] No llms.txt (optional)

https://fizquiz.ru/llms.txt soft-returns the SPA shell. llms.txt is ignored by Google and is not a ranking factor, but some agent tooling reads it.

**Fix:** Low priority. If added, serve a real static /llms.txt summarising what FizQuiz is, the 9 topics, and linking the key pages. Skip if time-constrained.
