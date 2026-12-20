import db from "../db/db.js";
import { sendTelegramMessage } from "../services/telegramLinkBot.js";
import { syncAchievements } from "../services/achievements.js";

// POST /api/v1/sessions — записать пройденное занятие (тренировочный вариант
// по одной теме, с автопроверкой — аналог дуэли, но без соперника)
export function createSession(req, res) {
  const { subjectId, subjectName, topicKey, topicTitle, questionCount, correctCount } = req.body || {};

  if (
    typeof subjectId !== "number" ||
    typeof subjectName !== "string" ||
    !subjectName.trim() ||
    typeof topicKey !== "string" ||
    !topicKey.trim() ||
    typeof topicTitle !== "string" ||
    !topicTitle.trim() ||
    !Number.isInteger(questionCount) ||
    questionCount <= 0 ||
    !Number.isInteger(correctCount) ||
    correctCount < 0 ||
    correctCount > questionCount
  ) {
    return res.status(400).json({ error: "Некорректные данные занятия" });
  }

  db.prepare(
    `INSERT INTO practice_sessions
       (user_id, subject_id, subject_name, topic_key, topic_title, question_count, correct_count)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(req.user.id, subjectId, subjectName.trim(), topicKey.trim(), topicTitle.trim(), questionCount, correctCount);

  const { streak } = computeStreakInfo(req.user.id);
  notifySessionComplete(req.user.id, { topicTitle: topicTitle.trim(), questionCount, correctCount, streak });

  const newAchievements = syncAchievements(req.user.id);
  notifyNewAchievements(req.user.id, newAchievements);

  res.status(201).json({ ok: true, streak, newAchievements });
}

// Уведомление в Telegram о новых достижениях — как и остальные уведомления,
// не блокирует ответ API и не падает, если Telegram не привязан/недоступен.
function notifyNewAchievements(userId, achievements) {
  if (!achievements.length) return;
  const user = db.prepare("SELECT telegram_chat_id FROM users WHERE id = ?").get(userId);
  if (!user?.telegram_chat_id) return;

  for (const a of achievements) {
    sendTelegramMessage(user.telegram_chat_id, `🏆 Новое достижение: «${a.title}» — ${a.description}`).catch(() => {});
  }
}

// Уведомление в Telegram о пройденном занятии — не блокирует ответ API и не
// ломает его, если у пользователя не привязан Telegram или бот недоступен.
function notifySessionComplete(userId, { topicTitle, questionCount, correctCount, streak }) {
  const user = db.prepare("SELECT telegram_chat_id FROM users WHERE id = ?").get(userId);
  if (!user?.telegram_chat_id) return;

  const lines = [
    `Занятие «${topicTitle}» пройдено: ${correctCount} из ${questionCount} верно ✅`,
    streak > 1 ? `🔥 Серия: ${streak} дней подряд — не останавливайся!` : "Так держать — приходи заниматься завтра, чтобы начать серию 🔥",
  ];
  sendTelegramMessage(user.telegram_chat_id, lines.join("\n")).catch(() => {});
}

// GET /api/v1/sessions/mine — последние занятия текущего пользователя
export function listMySessions(req, res) {
  const rows = db
    .prepare(
      `SELECT id, subject_name, topic_key, topic_title, question_count, correct_count, created_at
       FROM practice_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
    )
    .all(req.user.id);

  res.json({
    sessions: rows.map((r) => ({
      id: r.id,
      subjectName: r.subject_name,
      topicKey: r.topic_key,
      topicTitle: r.topic_title,
      questionCount: r.question_count,
      correctCount: r.correct_count,
      createdAt: r.created_at,
    })),
  });
}

// Даты (UTC, YYYY-MM-DD), в которые пользователь занимался — тренировки
// и/или сыгранные дуэли. Используется для счётчика "дней подряд".
function getActiveDates(userId) {
  const sessionDates = db
    .prepare(`SELECT DISTINCT DATE(created_at) AS d FROM practice_sessions WHERE user_id = ?`)
    .all(userId)
    .map((r) => r.d);

  const duelDates = db
    .prepare(
      `SELECT DISTINCT DATE(finished_at) AS d FROM duels
       WHERE status = 'finished' AND finished_at IS NOT NULL AND (player1_id = ? OR player2_id = ?)`
    )
    .all(userId, userId)
    .map((r) => r.d);

  return new Set([...sessionDates, ...duelDates]);
}

function computeCurrentStreak(datesSet) {
  const today = new Date();
  const cursor = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const todayStr = cursor.toISOString().slice(0, 10);

  // Если сегодня ещё не позанимались — серия не обнуляется сама по себе,
  // считаем от вчерашнего дня (серия "жива", пока не пропущен целый день).
  if (!datesSet.has(todayStr)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  while (datesSet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

function computeLongestStreak(datesSet) {
  const sorted = Array.from(datesSet).sort();
  let longest = 0;
  let current = 0;
  let prevDate = null;

  for (const d of sorted) {
    if (prevDate) {
      const diffDays = Math.round((new Date(`${d}T00:00:00Z`) - new Date(`${prevDate}T00:00:00Z`)) / 86400000);
      current = diffDays === 1 ? current + 1 : 1;
    } else {
      current = 1;
    }
    longest = Math.max(longest, current);
    prevDate = d;
  }
  return longest;
}

export function computeStreakInfo(userId) {
  const dates = getActiveDates(userId);
  return {
    streak: computeCurrentStreak(dates),
    longestStreak: computeLongestStreak(dates),
  };
}

// Точность по каждой теме, где были занятия — используется для
// "лучшая/худшая тема" в профиле.
export function computeTopicStats(userId) {
  const rows = db
    .prepare(
      `SELECT topic_key, topic_title,
              SUM(correct_count) AS correct, SUM(question_count) AS total, COUNT(*) AS sessions
       FROM practice_sessions WHERE user_id = ? GROUP BY topic_key`
    )
    .all(userId);

  return rows.map((r) => ({
    topicKey: r.topic_key,
    topicTitle: r.topic_title,
    sessions: r.sessions,
    correct: r.correct,
    total: r.total,
    accuracy: r.total > 0 ? Math.round((r.correct / r.total) * 100) : 0,
  }));
}

// GET /api/v1/sessions/streak — счётчик занятий (дней) подряд
export function getStreak(req, res) {
  res.json(computeStreakInfo(req.user.id));
}
