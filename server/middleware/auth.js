import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "change-this-secret-in-production";

// Достаёт токен из заголовка Authorization: Bearer <token>
// и кладёт данные пользователя в req.user.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.sub, username: payload.username };
    next();
  } catch {
    return res.status(401).json({ error: "Недействительный или истёкший токен" });
  }
}

// Как requireAuth, но не блокирует запрос без токена — просто не заполняет
// req.user. Нужно для эндпоинтов, доступных и анонимно, и залогиненным
// пользователям (например, /api/v1/reports).
export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) return next();

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.sub, username: payload.username };
  } catch {
    // Токен есть, но невалидный/истёк — просто считаем запрос анонимным
  }
  next();
}
