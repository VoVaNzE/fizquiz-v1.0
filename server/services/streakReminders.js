import db from "../db/db.js";
import { sendTelegramMessage } from "./telegramLinkBot.js";
import { computeStreakInfo } from "../controllers/sessionsController.js";

// В который час (по времени сервера — см. переменную TZ в .env) слать
// напоминание тем, кто ещё не позанимался сегодня, но у кого есть серия.
const WARNING_HOUR = 19;
const CHECK_INTERVAL_MS = 15 * 60 * 1000;

const THREATS = [
  (streak) => `😤 Твоя серия из ${streak} ${daysWord(streak)} ещё жива... но не долго. Зайди на fizquiz.ru и пройди хотя бы одно занятие сегодня, иначе завтра начнёшь с нуля.`,
  (streak) => `⏰ Часики тикают! Серия в ${streak} ${daysWord(streak)} сгорит в полночь, если сегодня не позанимаешься. Пять минут — и она спасена.`,
  (streak) => `💔 Не дай серии из ${streak} ${daysWord(streak)} умереть просто так. Одно занятие — и она снова в безопасности.`,
];

function daysWord(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return "дней";
  if (mod10 === 1) return "день";
  if (mod10 >= 2 && mod10 <= 4) return "дня";
  return "дней";
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function runCheck() {
  const now = new Date();
  if (now.getHours() !== WARNING_HOUR) return;

  const today = todayStr();
  const users = db
    .prepare(
      `SELECT id, telegram_chat_id FROM users
       WHERE telegram_chat_id IS NOT NULL
         AND (telegram_last_warning_date IS NULL OR telegram_last_warning_date != ?)`
    )
    .all(today);

  for (const user of users) {
    const { streak, activeToday } = computeStreakInfoWithToday(user.id, today);
    if (streak > 0 && !activeToday) {
      const message = THREATS[Math.floor(Math.random() * THREATS.length)](streak);
      sendTelegramMessage(user.telegram_chat_id, message).catch(() => {});
    }
    // Отмечаем день проверенным независимо от результата — чтобы не слать
    // повторно в течение того же дня и не долбить каждые 15 минут.
    db.prepare("UPDATE users SET telegram_last_warning_date = ? WHERE id = ?").run(today, user.id);
  }
}

function computeStreakInfoWithToday(userId, today) {
  const { streak } = computeStreakInfo(userId);
  const hasSessionToday = db
    .prepare(`SELECT 1 FROM practice_sessions WHERE user_id = ? AND DATE(created_at) = ? LIMIT 1`)
    .get(userId, today);
  const hasDuelToday = db
    .prepare(
      `SELECT 1 FROM duels WHERE status = 'finished' AND DATE(finished_at) = ?
       AND (player1_id = ? OR player2_id = ?) LIMIT 1`
    )
    .get(today, userId, userId);
  return { streak, activeToday: !!hasSessionToday || !!hasDuelToday };
}

// Запускает периодическую проверку — вызывается один раз при старте сервера.
export function startStreakReminders() {
  setInterval(runCheck, CHECK_INTERVAL_MS);
  // и сразу один проход на случай, если сервер стартовал ровно в нужный час
  runCheck();
  console.log(`Напоминания о серии занятий включены (проверка в ${WARNING_HOUR}:00 по времени сервера)`);
}
