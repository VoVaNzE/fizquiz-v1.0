import db from "../db/db.js";
import { ACHIEVEMENTS } from "../data/achievements.js";
import { computeStreakInfo, computeTopicStats } from "../controllers/sessionsController.js";
import { computeDuelStats } from "../controllers/usersController.js";

// Столько тем физики сейчас в src/app/data/subjects.ts (id=3) — используется
// только для достижения "Энциклопедист". Если добавите/уберёте тему физики,
// поправьте и это число.
const PHYSICS_TOPIC_COUNT = 9;

function gatherStats(userId) {
  const user = db.prepare("SELECT rating, telegram_chat_id FROM users WHERE id = ?").get(userId);
  const duelStats = computeDuelStats(userId);
  const { longestStreak } = computeStreakInfo(userId);
  const topicStats = computeTopicStats(userId);

  const hasPerfectSession = !!db
    .prepare(`SELECT 1 FROM practice_sessions WHERE user_id = ? AND correct_count = question_count LIMIT 1`)
    .get(userId);

  return {
    rating: user?.rating ?? 0,
    telegramLinked: !!user?.telegram_chat_id,
    ...duelStats,
    longestStreak,
    totalSessions: topicStats.reduce((sum, t) => sum + t.sessions, 0),
    hasPerfectSession,
    hasMasteredTopic: topicStats.some((t) => t.sessions >= 3 && t.accuracy === 100),
    distinctTopicsPracticed: topicStats.length,
    totalTopicsAvailable: PHYSICS_TOPIC_COUNT,
  };
}

function unlockedIds(userId) {
  return new Set(
    db
      .prepare("SELECT achievement_id FROM achievement_unlocks WHERE user_id = ?")
      .all(userId)
      .map((r) => r.achievement_id)
  );
}

// Пересчитывает достижения по актуальной статистике и записывает новые
// разблокировки в БД. Возвращает только что открытые (для тостов/уведомлений) —
// вызывать после событий, которые могут что-то разблокировать (занятие,
// завершённая дуэль, привязка Telegram).
export function syncAchievements(userId) {
  const stats = gatherStats(userId);
  const already = unlockedIds(userId);
  const newly = [];

  for (const achievement of ACHIEVEMENTS) {
    if (already.has(achievement.id)) continue;
    if (achievement.check(stats)) {
      db.prepare("INSERT OR IGNORE INTO achievement_unlocks (user_id, achievement_id) VALUES (?, ?)").run(
        userId,
        achievement.id
      );
      newly.push({ id: achievement.id, title: achievement.title, description: achievement.description, icon: achievement.icon });
    }
  }

  return newly;
}

// GET /api/v1/achievements/mine — весь каталог с отметкой, что уже открыто
export function getMyAchievements(req, res) {
  // На всякий случай досчитываем перед отдачей — не только по триггерам
  // событий, чтобы после ручных правок в БД или гонки условий ничего не повисло.
  syncAchievements(req.user.id);

  const unlockedRows = db
    .prepare("SELECT achievement_id, unlocked_at FROM achievement_unlocks WHERE user_id = ?")
    .all(req.user.id);
  const unlockedMap = new Map(unlockedRows.map((r) => [r.achievement_id, r.unlocked_at]));

  const achievements = ACHIEVEMENTS.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    icon: a.icon,
    unlocked: unlockedMap.has(a.id),
    unlockedAt: unlockedMap.get(a.id) || null,
  }));

  res.json({
    achievements,
    unlockedCount: unlockedMap.size,
    totalCount: ACHIEVEMENTS.length,
  });
}

// GET /api/v1/achievements/:username — публичный список достижений (для чужого профиля)
export function getPublicAchievements(req, res) {
  const user = db.prepare("SELECT id FROM users WHERE username = ?").get(req.params.username);
  if (!user) return res.status(404).json({ error: "Пользователь не найден" });

  syncAchievements(user.id);

  const unlockedRows = db
    .prepare("SELECT achievement_id, unlocked_at FROM achievement_unlocks WHERE user_id = ?")
    .all(user.id);
  const unlockedMap = new Map(unlockedRows.map((r) => [r.achievement_id, r.unlocked_at]));

  const achievements = ACHIEVEMENTS.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    icon: a.icon,
    unlocked: unlockedMap.has(a.id),
    unlockedAt: unlockedMap.get(a.id) || null,
  }));

  res.json({
    achievements,
    unlockedCount: unlockedMap.size,
    totalCount: ACHIEVEMENTS.length,
  });
}
