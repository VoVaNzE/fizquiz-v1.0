// Простое ограничение частоты запросов в памяти процесса (без внешних
// зависимостей). Для одного инстанса сервера этого достаточно, чтобы
// защитить форму репортов от спама и случайного дабл-клика.
export function rateLimit({ windowMs, max }) {
  const hits = new Map(); // ip -> [timestamps]

  return function rateLimitMiddleware(req, res, next) {
    const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
    const now = Date.now();
    const timestamps = (hits.get(ip) || []).filter((t) => now - t < windowMs);

    if (timestamps.length >= max) {
      return res.status(429).json({
        error: "Слишком много репортов подряд. Попробуйте немного позже.",
      });
    }

    timestamps.push(now);
    hits.set(ip, timestamps);
    next();
  };
}
