import db from "../db/db.js";
import { generateDuelCode } from "../utils/duelCode.js";

// Отдельный бот от того, что шлёт репорты об ошибках (см. services/telegram.js) —
// этот отвечает пользователям напрямую (привязка аккаунта, уведомления).
const BOT_TOKEN = process.env.TELEGRAM_LINK_BOT_TOKEN || "";
const API = `https://api.telegram.org/bot${BOT_TOKEN}`;
const CODE_TTL_MS = 15 * 60 * 1000;

let pollOffset = 0;
let pollingStarted = false;

function isConfigured() {
  return !!BOT_TOKEN;
}

// Отправляет сообщение конкретному пользователю в Telegram. Используется и
// ботом (ответы на команды), и остальным сервером (уведомления о занятиях,
// напоминания о серии) — поэтому экспортируется отдельно.
export async function sendTelegramMessage(chatId, text) {
  if (!isConfigured() || !chatId) return;
  try {
    await fetch(`${API}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    });
  } catch (err) {
    console.error("Не удалось отправить сообщение в Telegram:", err.message);
  }
}

function newExpiry() {
  return new Date(Date.now() + CODE_TTL_MS).toISOString().replace("T", " ").slice(0, 19);
}

function generateUniqueCode() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateDuelCode(8);
    const exists = db.prepare("SELECT 1 FROM telegram_link_codes WHERE code = ?").get(candidate);
    if (!exists) return candidate;
  }
  return null;
}

// Код для существующего аккаунта: создаётся с сайта залогиненным
// пользователем, привязывается когда он пришлёт боту "/link КОД".
export function createLinkCodeForUser(userId) {
  const code = generateUniqueCode();
  if (!code) throw new Error("Не удалось сгенерировать код, попробуйте ещё раз");
  db.prepare(
    `INSERT INTO telegram_link_codes (code, kind, user_id, expires_at) VALUES (?, 'link', ?, ?)`
  ).run(code, userId, newExpiry());
  return code;
}

// Код для новой регистрации: создаётся ботом в /start, chat_id уже известен —
// используется потом на сайте в форме регистрации.
function createPreregisterCode(chatId, telegramUsername) {
  const code = generateUniqueCode();
  if (!code) return null;
  db.prepare(
    `INSERT INTO telegram_link_codes (code, kind, chat_id, telegram_username, expires_at)
     VALUES (?, 'preregister', ?, ?, ?)`
  ).run(code, String(chatId), telegramUsername || null, newExpiry());
  return code;
}

// Использует код kind='preregister' при регистрации нового пользователя на
// сайте — возвращает chat_id для привязки или null, если код невалиден.
export function consumePreregisterCode(code) {
  if (!code || typeof code !== "string") return null;
  const row = db
    .prepare(
      `SELECT * FROM telegram_link_codes
       WHERE code = ? AND kind = 'preregister' AND used_at IS NULL AND expires_at > datetime('now')`
    )
    .get(code.trim().toUpperCase());
  if (!row) return null;
  db.prepare("UPDATE telegram_link_codes SET used_at = datetime('now') WHERE code = ?").run(row.code);
  return { chatId: row.chat_id, telegramUsername: row.telegram_username };
}

function handleStart(chatId, telegramUsername) {
  const existingUser = db.prepare("SELECT username FROM users WHERE telegram_chat_id = ?").get(String(chatId));
  if (existingUser) {
    return sendTelegramMessage(
      chatId,
      `Этот чат уже привязан к аккаунту ${existingUser.username} на fizquiz.ru 👍\nЕсли захотите отвязать — используйте кнопку в профиле на сайте.`
    );
  }

  const code = createPreregisterCode(chatId, telegramUsername);
  const lines = [
    "Привет! Это бот FizQuiz — буду напоминать о занятиях и присылать уведомления о сериях 🔥",
    "",
    "Если у вас уже есть аккаунт на сайте — зайдите в профиль, нажмите «Привязать Telegram» и пришлите мне полученный код командой:",
    "/link КОД",
    "",
    code
      ? `Если аккаунта ещё нет — вот код для регистрации: ${code}\nВведите его в форме регистрации на fizquiz.ru (поле «Код от Telegram»), и уведомления сразу будут приходить сюда. Код действует 15 минут.`
      : "Не удалось выдать код регистрации, попробуйте написать /start ещё раз чуть позже.",
  ];
  return sendTelegramMessage(chatId, lines.join("\n"));
}

function handleLink(chatId, telegramUsername, codeArg) {
  const code = (codeArg || "").trim().toUpperCase();
  if (!code) {
    return sendTelegramMessage(chatId, "Пришлите код вместе с командой, например: /link AB12CD34");
  }

  const row = db
    .prepare(
      `SELECT * FROM telegram_link_codes
       WHERE code = ? AND kind = 'link' AND used_at IS NULL AND expires_at > datetime('now')`
    )
    .get(code);

  if (!row) {
    return sendTelegramMessage(chatId, "Код не найден или истёк — получите новый в профиле на сайте.");
  }

  const alreadyLinked = db.prepare("SELECT id FROM users WHERE telegram_chat_id = ?").get(String(chatId));
  if (alreadyLinked) {
    return sendTelegramMessage(chatId, "Этот Telegram уже привязан к другому аккаунту.");
  }

  db.prepare("UPDATE users SET telegram_chat_id = ?, telegram_username = ? WHERE id = ?").run(
    String(chatId),
    telegramUsername || null,
    row.user_id
  );
  db.prepare("UPDATE telegram_link_codes SET used_at = datetime('now') WHERE code = ?").run(code);

  const user = db.prepare("SELECT username FROM users WHERE id = ?").get(row.user_id);
  return sendTelegramMessage(
    chatId,
    `✅ Готово! Telegram привязан к аккаунту ${user?.username || ""}. Буду писать о занятиях и напоминать о серии.`
  );
}

function handleUnlink(chatId) {
  const user = db.prepare("SELECT username FROM users WHERE telegram_chat_id = ?").get(String(chatId));
  if (!user) {
    return sendTelegramMessage(chatId, "Этот чат ни к чему не привязан.");
  }
  db.prepare("UPDATE users SET telegram_chat_id = NULL WHERE telegram_chat_id = ?").run(String(chatId));
  return sendTelegramMessage(chatId, "Telegram отвязан. Если захотите вернуть уведомления — /start.");
}

async function handleUpdate(update) {
  const message = update.message;
  if (!message || typeof message.text !== "string") return;

  const chatId = message.chat.id;
  const telegramUsername = message.from?.username || null;
  const text = message.text.trim();

  if (text === "/start") return handleStart(chatId, telegramUsername);
  if (text.startsWith("/link")) return handleLink(chatId, telegramUsername, text.slice(5));
  if (text === "/unlink") return handleUnlink(chatId);

  return sendTelegramMessage(
    chatId,
    "Не понял команду. Доступно: /start, /link КОД, /unlink"
  );
}

async function pollOnce() {
  const response = await fetch(`${API}/getUpdates?timeout=25&offset=${pollOffset}`);
  if (!response.ok) return;
  const data = await response.json();
  if (!data.ok || !Array.isArray(data.result)) return;

  for (const update of data.result) {
    pollOffset = update.update_id + 1;
    try {
      await handleUpdate(update);
    } catch (err) {
      console.error("Ошибка обработки Telegram-обновления:", err.message);
    }
  }
}

// Запускает бесконечный цикл long polling — вызывается один раз при старте
// сервера. Если бот не настроен (нет токена), просто ничего не делает.
export function startTelegramLinkBot() {
  if (!isConfigured() || pollingStarted) return;
  pollingStarted = true;

  (async function loop() {
    while (true) {
      try {
        await pollOnce();
      } catch (err) {
        console.error("Ошибка Telegram-поллинга:", err.message);
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  })();

  console.log("Telegram-бот привязки аккаунтов запущен (long polling)");
}
