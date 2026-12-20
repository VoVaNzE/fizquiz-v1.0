# Performance (Core Web Vitals) — findings

**Category score: 34/100**

## What works

- No layout shift observed in the lab render (fixed hero, no late-loading banners) — CLS likely fine.
- Interactions are lightweight (buttons, canvas scratchpad, local state) — INP likely within budget once the bundle is parsed.
- Assets are gzip-compressed, content-hashed and long-cached.

## Findings

### [High] LCP is gated behind full JS execution

Because the page is 100% client-rendered, the LCP element (hero H1 text) cannot paint until the 888 KB / ~260 KB-gzip bundle downloads, parses and React hydrates — ~2.9 s in the lab renderer on a fast connection. On a mid-range Android over mobile data this comfortably exceeds the 2.5 s 'good' LCP threshold.

**Fix:** Prerender the public routes (see Technical) so the H1 and hero copy are in the initial HTML — that makes LCP a text paint at ~FCP. Combine with code-splitting to cut the parse cost. Preload the main JS/CSS and the font.

### [Medium] Render-blocking font + no font-display strategy

Space Grotesk + Inter are loaded from Google Fonts via @import inside the CSS bundle (fonts.css → @import url(fonts.googleapis.com...)). @import inside CSS is render-blocking and serialized after the CSS downloads; there is no <link rel=preconnect> to fonts.gstatic.com and no explicit font-display.

**Fix:** Move fonts to <link rel=preconnect> + <link rel=stylesheet> in index.html <head> (or self-host via @fontsource), add &display=swap, and preload the one or two woff2 files actually used above the fold.

### [Medium] Heavy libraries in the critical path

recharts, react-pdf + pdfjs worker, @mui/material, react-dnd, embla, motion, canvas-confetti are bundled into the initial chunk. Most users hitting the homepage never trigger any of them.

**Fix:** Lazy-load per route as in the Technical code-splitting item; move the pdf.js worker to a dynamic import triggered only on the topic page.

### [Info] Field data unavailable

PageSpeed Insights hit its shared-key rate limit and CrUX needs a Google API key (not configured on this machine), so no real-user LCP/INP/CLS. All performance notes below are lab/structural estimates.

**Fix:** Connect a Google API key (PSI + CrUX) or open Yandex.Metrica's Web Vitals report to get field data. Re-run /seo google after credentials are set.
