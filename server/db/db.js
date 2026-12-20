import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Файл базы данных лежит рядом, в server/db/db.sqlite
// DB_PATH можно задать, чтобы хранить базу на постоянном томе (Railway Volume).
const dbPath = process.env.DB_PATH || path.join(__dirname, "db.sqlite");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

// Добавляет колонку в таблицу, если её ещё нет — безопасно для уже
// существующих баз данных (не пересоздаёт таблицу).
function ensureColumn(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 1000,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS duels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'waiting',
      mode TEXT NOT NULL DEFAULT 'invite',
      topics TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      questions TEXT NOT NULL,
      player1_id INTEGER NOT NULL REFERENCES users(id),
      player1_username TEXT NOT NULL,
      player2_id INTEGER REFERENCES users(id),
      player2_username TEXT,
      player1_score INTEGER,
      player2_score INTEGER,
      player1_finished_at TEXT,
      player2_finished_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      started_at TEXT,
      finished_at TEXT
    )
  `);

  // Миграции для баз, созданных до появления рейтинга (ELO).
  ensureColumn("users", "rating", "INTEGER NOT NULL DEFAULT 1000");
  ensureColumn("duels", "player1_rating_before", "INTEGER");
  ensureColumn("duels", "player2_rating_before", "INTEGER");
  ensureColumn("duels", "player1_rating_after", "INTEGER");
  ensureColumn("duels", "player2_rating_after", "INTEGER");

  db.exec(`
    CREATE TABLE IF NOT EXISTS duel_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      username TEXT NOT NULL,
      topics_key TEXT NOT NULL,
      topics TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      questions TEXT NOT NULL,
      duel_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // "Занятия" — тренировочные варианты по одной теме (аналог дуэли, но соло,
  // без соперника). Одна строка = одно пройденное занятие.
  db.exec(`
    CREATE TABLE IF NOT EXISTS practice_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      subject_id INTEGER NOT NULL,
      subject_name TEXT NOT NULL,
      topic_key TEXT NOT NULL,
      topic_title TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Привязка Telegram-аккаунта — для уведомлений о занятиях/сериях.
  ensureColumn("users", "telegram_chat_id", "TEXT");
  ensureColumn("users", "telegram_username", "TEXT");
  ensureColumn("users", "telegram_last_warning_date", "TEXT");

  // Одноразовые коды для привязки Telegram — в обе стороны:
  // kind='link' — код создан на сайте залогиненным пользователем, привязывается
  //   когда он присылает боту "/link КОД" (тогда узнаём его chat_id).
  // kind='preregister' — код выдан ботом в /start ещё до регистрации на сайте
  //   (chat_id уже известен), используется потом в форме регистрации.
  db.exec(`
    CREATE TABLE IF NOT EXISTS telegram_link_codes (
      code TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id),
      chat_id TEXT,
      telegram_username TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL,
      used_at TEXT
    )
  `);

  // Разблокированные достижения — каталог самих достижений живёт в коде
  // (server/data/achievements.js), тут только факт и дата разблокировки.
  db.exec(`
    CREATE TABLE IF NOT EXISTS achievement_unlocks (
      user_id INTEGER NOT NULL REFERENCES users(id),
      achievement_id TEXT NOT NULL,
      unlocked_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, achievement_id)
    )
  `);
}

export default db;
