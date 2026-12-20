// Прокси для картинок из открытого банка ФИПИ.
//
// Зачем: картинки заданий лежат на oge.fipi.ru без CORS-заголовков, поэтому
// фронт не может прочитать их байты (нужно для вставки в скачиваемый Word-файл
// с заданиями). Сервер запросам CORS не подчиняется — качает и отдаёт обратно.
//
// SSRF: разрешаем строго хост oge.fipi.ru по https, только картинки.

const ALLOWED_HOST = "oge.fipi.ru";
const MAX_BYTES = 5 * 1024 * 1024;

export async function proxyFipiImage(req, res) {
  const raw = req.query.url;
  if (typeof raw !== "string" || !raw) {
    return res.status(400).json({ error: "Не передан параметр url" });
  }

  let target;
  try {
    target = new URL(raw);
  } catch {
    return res.status(400).json({ error: "Некорректный url" });
  }

  if (target.protocol !== "https:" || target.hostname !== ALLOWED_HOST) {
    return res.status(400).json({ error: "Разрешены только картинки с oge.fipi.ru" });
  }

  try {
    const upstream = await fetch(target.href, {
      headers: { "User-Agent": "FizQuiz/1.0 (+worksheet export)" },
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });

    if (!upstream.ok) {
      return res.status(502).json({ error: `ФИПИ вернул ${upstream.status}` });
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) {
      return res.status(415).json({ error: "По ссылке не картинка" });
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.length > MAX_BYTES) {
      return res.status(413).json({ error: "Картинка слишком большая" });
    }

    res.set("Content-Type", contentType);
    res.set("Cache-Control", "public, max-age=604800, immutable");
    res.send(buf);
  } catch (err) {
    const timedOut = err && err.name === "TimeoutError";
    res.status(timedOut ? 504 : 502).json({
      error: timedOut ? "ФИПИ не ответил вовремя" : "Не удалось загрузить картинку",
    });
  }
}
