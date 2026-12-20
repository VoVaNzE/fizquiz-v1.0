// Пре-рендер публичных страниц после `vite build`.
//
// Зачем: fizquiz.ru — SPA, и без этого краулеры (особенно Яндекс) и AI-движки
// видят пустую оболочку. Скрипт поднимает `vite preview`, обходит публичные
// маршруты headless-браузером и сохраняет готовый HTML (с реальным H1, текстом
// и per-route <head>) в dist/<путь>/index.html. Плюс регенерит sitemap.xml и
// рисует og-image.png.
//
// Если Playwright/Chromium не установлен — печатает подсказку и выходит с 0,
// чтобы обычная сборка не падала (тогда используйте `npm run build:spa`).

import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import net from "node:net";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const ORIGIN_HOST = "127.0.0.1";
const PORT = 4319;
const SITE = "https://fizquiz.ru";

const TOPICS = [
  "Кинематика",
  "Динамика",
  "Законы сохранения",
  "Статика",
  "Электростатика",
  "Постоянный ток",
  "Магнитные явления",
  "Колебания и волны",
  "Оптика",
];

const ROUTES = ["/", "/subjects/3", ...TOPICS.map((_, i) => `/subjects/3/topics/${i + 1}`)];

function waitForPort(port, timeoutMs = 20000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const s = net.connect(port, ORIGIN_HOST);
      s.once("connect", () => { s.destroy(); resolve(); });
      s.once("error", () => {
        s.destroy();
        if (Date.now() - start > timeoutMs) reject(new Error("preview server did not start"));
        else setTimeout(tick, 250);
      });
    };
    tick();
  });
}

async function main() {
  if (!existsSync(join(DIST, "index.html"))) {
    console.error("prerender: dist/index.html не найден — сначала `vite build`.");
    process.exit(1);
  }

  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.warn(
      "\nprerender: пакет `playwright` не установлен — пропускаю пре-рендер.\n" +
        "  Установите:  npm i -D playwright && npx playwright install chromium\n" +
        "  Пока сборка остаётся SPA (для SEO нужен пре-рендер).\n"
    );
    process.exit(0);
  }

  const viteBin = join(ROOT, "node_modules", "vite", "bin", "vite.js");
  const preview = spawn(
    process.execPath,
    [viteBin, "preview", "--port", String(PORT), "--host", ORIGIN_HOST, "--strictPort"],
    { cwd: ROOT, stdio: "ignore" }
  );
  const stopPreview = () => { try { preview.kill(); } catch {} };
  process.on("exit", stopPreview);

  let browser;
  try {
    await waitForPort(PORT);
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

    let ok = 0;
    for (const route of ROUTES) {
      const url = `http://${ORIGIN_HOST}:${PORT}${route}`;
      try {
        await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
        // Ждём, пока приложение отрисует содержимое (H1 в потоке).
        await page.waitForSelector("main h1, #root h1", { timeout: 15000 });
        await page.waitForFunction(() => document.title && !/^\s*$/.test(document.title), null, {
          timeout: 5000,
        }).catch(() => {});
        await page.waitForTimeout(400);

        const html = "<!DOCTYPE html>\n" + (await page.content()).replace(/^<!DOCTYPE html>/i, "");
        const outDir = route === "/" ? DIST : join(DIST, route);
        mkdirSync(outDir, { recursive: true });
        writeFileSync(join(outDir, "index.html"), html, "utf8");
        ok++;
        console.log(`prerender: ${route}`);
      } catch (err) {
        console.warn(`prerender: пропущен ${route} — ${err.message}`);
      }
    }

    await buildOgImage(page);
    await browser.close();
    browser = null;

    writeSitemap();
    console.log(`\nprerender: готово, страниц ${ok}/${ROUTES.length}.`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    stopPreview();
  }
}

async function buildOgImage(page) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Space+Grotesk:wght@700&display=swap');
    *{margin:0;box-sizing:border-box}
    body{width:1200px;height:630px;overflow:hidden;font-family:Inter,system-ui,sans-serif}
    .bg{width:100%;height:100%;background:linear-gradient(135deg,#1e3ec8,#2b53f5);color:#fff;
        padding:80px;display:flex;flex-direction:column;justify-content:center;position:relative}
    .bg::before{content:"";position:absolute;inset:0;
        background-image:linear-gradient(rgba(255,255,255,.12) 1px,transparent 1px),
        linear-gradient(90deg,rgba(255,255,255,.12) 1px,transparent 1px);background-size:40px 40px;
        -webkit-mask-image:linear-gradient(180deg,#000 30%,transparent);mask-image:linear-gradient(180deg,#000 30%,transparent)}
    .brand{display:flex;align-items:center;gap:16px;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:40px;position:relative}
    .mark{width:56px;height:56px;border-radius:14px;background:rgba(255,255,255,.18);
          display:flex;align-items:center;justify-content:center}
    h1{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:76px;line-height:1.05;margin:40px 0 20px;position:relative}
    p{font-size:30px;color:rgba(255,255,255,.9);position:relative}
  </style></head><body><div class="bg">
    <div class="brand"><div class="mark">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="#fff"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>
    </div>FizQuiz</div>
    <h1>Подготовка к ОГЭ<br>по физике</h1>
    <p>Теория по темам · задания ФИПИ · тренажёр · дуэли 1×1</p>
  </div></body></html>`;
  try {
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const buf = await page.screenshot({ type: "png" });
    writeFileSync(join(DIST, "og-image.png"), buf);
    // положим и в public/, чтобы `build:spa` без пре-рендера тоже имел картинку
    writeFileSync(join(ROOT, "public", "og-image.png"), buf);
    console.log("prerender: og-image.png");
  } catch (err) {
    console.warn(`prerender: og-image не собрана — ${err.message}`);
  }
}

function writeSitemap() {
  const urls = [
    { loc: "/", freq: "weekly", pri: "1.0" },
    { loc: "/subjects/3", freq: "monthly", pri: "0.9" },
    ...TOPICS.map((_, i) => ({ loc: `/subjects/3/topics/${i + 1}`, freq: "monthly", pri: "0.8" })),
    { loc: "/leaderboard", freq: "daily", pri: "0.4" },
  ];
  const today = new Date().toISOString().slice(0, 10);
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url><loc>${SITE}${u.loc}</loc><lastmod>${today}</lastmod>` +
          `<changefreq>${u.freq}</changefreq><priority>${u.pri}</priority></url>`
      )
      .join("\n") +
    `\n</urlset>\n`;
  writeFileSync(join(DIST, "sitemap.xml"), xml, "utf8");
  if (existsSync(join(ROOT, "public"))) cpSync(join(DIST, "sitemap.xml"), join(ROOT, "public", "sitemap.xml"));
  console.log("prerender: sitemap.xml");
}

main().catch((err) => {
  console.error("prerender:", err);
  process.exit(1);
});
