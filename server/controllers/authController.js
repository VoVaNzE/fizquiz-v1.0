import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../db/db.js";
import { consumePreregisterCode } from "../services/telegramLinkBot.js";
import { isBlockedUsername } from "../utils/usernameFilter.js";

const JWT_SECRET = process.env.JWT_SECRET || "change-this-secret-in-production";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

const USERNAME_RE = /^[a-zA-Zа-яА-ЯёЁ0-9_-]{3,32}$/;

function signToken(user) {
  return jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

export function register(req, res) {
  const { username, password, telegramCode } = req.body || {};

  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Укажите имя пользователя и пароль" });
  }

  const cleanUsername = username.trim();

  if (!USERNAME_RE.test(cleanUsername)) {
    return res.status(400).json({
      error: "Имя пользователя должно быть от 3 до 32 символов (буквы, цифры, _ и -)",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: "Пароль должен быть не короче 6 символов" });
  }

  if (isBlockedUsername(cleanUsername)) {
    return res.status(400).json({
      error: "Это имя пользователя недопустимо. Пожалуйста, выберите другое",
    });
  }

  const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(cleanUsername);
  if (existing) {
    return res.status(409).json({ error: "Такое имя пользователя уже занято" });
  }

  const passwordHash = bcrypt.hashSync(password, 10);

  const info = db
    .prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)")
    .run(cleanUsername, passwordHash);

  // Если при регистрации указан код, заранее выданный ботом — сразу
  // привязываем Telegram-чат к новому аккаунту. Невалидный/просроченный код
  // не мешает регистрации — просто ничего не привязываем.
  let telegramLinked = false;
  if (typeof telegramCode === "string" && telegramCode.trim()) {
    const linked = consumePreregisterCode(telegramCode);
    if (linked?.chatId) {
      db.prepare("UPDATE users SET telegram_chat_id = ?, telegram_username = ? WHERE id = ?").run(
        linked.chatId,
        linked.telegramUsername || null,
        info.lastInsertRowid
      );
      telegramLinked = true;
    }
  }

  const user = { id: info.lastInsertRowid, username: cleanUsername };
  const token = signToken(user);

  res.status(201).json({ token, user, telegramLinked });
}

export function login(req, res) {
  const { username, password } = req.body || {};

  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Укажите имя пользователя и пароль" });
  }

  const cleanUsername = username.trim();
  const row = db
    .prepare("SELECT id, username, password_hash FROM users WHERE username = ?")
    .get(cleanUsername);

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: "Неверное имя пользователя или пароль" });
  }

  const user = { id: row.id, username: row.username };
  const token = signToken(user);

  res.json({ token, user });
}

export function me(req, res) {
  // req.user заполняется middleware requireAuth
  res.json({ user: req.user });
}
