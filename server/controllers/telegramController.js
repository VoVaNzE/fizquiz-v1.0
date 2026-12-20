import db from "../db/db.js";
import { createLinkCodeForUser } from "../services/telegramLinkBot.js";

// POST /api/v1/telegram/link-code — сгенерировать код для привязки Telegram
// (пользователь уже залогинен на сайте, отправит код боту командой /link)
export function getLinkCode(req, res) {
  const user = db.prepare("SELECT telegram_chat_id FROM users WHERE id = ?").get(req.user.id);
  if (user?.telegram_chat_id) {
    return res.status(409).json({ error: "Telegram уже привязан к этому аккаунту" });
  }

  try {
    const code = createLinkCodeForUser(req.user.id);
    res.status(201).json({ code, expiresInMinutes: 15 });
  } catch (err) {
    res.status(500).json({ error: err.message || "Не удалось создать код" });
  }
}

// GET /api/v1/telegram/status — привязан ли Telegram у текущего пользователя
export function getStatus(req, res) {
  const user = db
    .prepare("SELECT telegram_chat_id, telegram_username FROM users WHERE id = ?")
    .get(req.user.id);
  res.json({
    linked: !!user?.telegram_chat_id,
    telegramUsername: user?.telegram_username || null,
  });
}

// DELETE /api/v1/telegram/link — отвязать Telegram от аккаунта
export function unlink(req, res) {
  db.prepare("UPDATE users SET telegram_chat_id = NULL, telegram_username = NULL WHERE id = ?").run(
    req.user.id
  );
  res.json({ ok: true });
}
