import db from "../db/db.js";
import { computeStreakInfo, computeTopicStats } from "./sessionsController.js";

const LEADERBOARD_LIMIT = 100;

const WINS_SQL = `
  SELECT COUNT(*) AS c FROM duels d
  WHERE d.status = 'finished' AND (
    (d.player1_id = ? AND d.player1_score > d.player2_score) OR
    (d.player2_id = ? AND d.player2_score > d.player1_score)
  )
`;
const LOSSES_SQL = `
  SELECT COUNT(*) AS c FROM duels d
  WHERE d.status = 'finished' AND (
    (d.player1_id = ? AND d.player1_score < d.player2_score) OR
    (d.player2_id = ? AND d.player2_score < d.player1_score)
  )
`;
const DRAWS_SQL = `
  SELECT COUNT(*) AS c FROM duels d
  WHERE d.status = 'finished' AND d.player1_score = d.player2_score
    AND (d.player1_id = ? OR d.player2_id = ?)
`;

export function computeDuelStats(userId) {
  const wins = db.prepare(WINS_SQL).get(userId, userId).c;
  const losses = db.prepare(LOSSES_SQL).get(userId, userId).c;
  const draws = db.prepare(DRAWS_SQL).get(userId, userId).c;
  return { wins, losses, draws, totalDuels: wins + losses + draws };
}

function computeUserStats(userId) {
  const user = db.prepare("SELECT id, username, rating, created_at FROM users WHERE id = ?").get(userId);
  if (!user) return null;

  const { wins, losses, draws, totalDuels } = computeDuelStats(userId);

  const rank = db.prepare("SELECT COUNT(*) AS c FROM users WHERE rating > ?").get(user.rating).c + 1;
  const totalUsers = db.prepare("SELECT COUNT(*) AS c FROM users").get().c;

  const { streak, longestStreak } = computeStreakInfo(userId);
  const topicStats = computeTopicStats(userId);
  const topicsWithSessions = topicStats.filter((t) => t.sessions > 0);
  const bestTopic = topicsWithSessions.length
    ? [...topicsWithSessions].sort((a, b) => b.accuracy - a.accuracy || b.sessions - a.sessions)[0]
    : null;
  const worstTopic = topicsWithSessions.length > 1
    ? [...topicsWithSessions].sort((a, b) => a.accuracy - b.accuracy || b.sessions - a.sessions)[0]
    : null;

  return {
    id: user.id,
    username: user.username,
    rating: user.rating,
    memberSince: user.created_at,
    wins,
    losses,
    draws,
    totalDuels,
    winRate: totalDuels > 0 ? Math.round((wins / totalDuels) * 100) : 0,
    rank,
    totalUsers,
    streak,
    longestStreak,
    totalSessions: topicStats.reduce((sum, t) => sum + t.sessions, 0),
    bestTopic,
    worstTopic,
  };
}

// GET /api/v1/users/leaderboard — таблица лидеров по рейтингу (Эло)
export function getLeaderboard(req, res) {
  const rows = db
    .prepare(
      `SELECT id, username, rating FROM users ORDER BY rating DESC, id ASC LIMIT ?`
    )
    .all(LEADERBOARD_LIMIT);

  const leaderboard = rows.map((row, index) => {
    const wins = db.prepare(WINS_SQL).get(row.id, row.id).c;
    const losses = db.prepare(LOSSES_SQL).get(row.id, row.id).c;
    const draws = db.prepare(DRAWS_SQL).get(row.id, row.id).c;
    return {
      rank: index + 1,
      id: row.id,
      username: row.username,
      rating: row.rating,
      wins,
      losses,
      draws,
      totalDuels: wins + losses + draws,
    };
  });

  res.json({ leaderboard, viewerId: req.user ? req.user.id : null });
}

// GET /api/v1/users/me — статистика и рейтинг текущего пользователя
export function getMyProfile(req, res) {
  const profile = computeUserStats(req.user.id);
  if (!profile) return res.status(404).json({ error: "Пользователь не найден" });
  res.json({ profile });
}

// GET /api/v1/users/:username — публичный профиль по имени пользователя
export function getPublicProfile(req, res) {
  const row = db.prepare("SELECT id FROM users WHERE username = ?").get(req.params.username);
  if (!row) return res.status(404).json({ error: "Пользователь не найден" });
  const profile = computeUserStats(row.id);
  res.json({ profile });
}
