import db from "../db/db.js";
import { generateDuelCode } from "../utils/duelCode.js";
import { computeEloUpdate } from "../utils/elo.js";
import { syncAchievements } from "../services/achievements.js";

const MIN_QUESTIONS = 3;
const MAX_QUESTIONS = 20;
const MAX_TOPICS = 20;
// Сколько ждать в очереди случайного подбора, прежде чем запись считается
// протухшей и её можно перезаписать/проигнорировать (на случай, если
// вкладку просто закрыли).
const QUEUE_TTL_MS = 5 * 60 * 1000;

function isValidQuestionRefs(questions, topics, questionCount) {
  if (!Array.isArray(questions) || questions.length !== questionCount) return false;
  const topicSet = new Set(topics);
  return questions.every(
    (q) =>
      q &&
      typeof q.topicKey === "string" &&
      topicSet.has(q.topicKey) &&
      typeof q.fipiId === "string" &&
      q.fipiId.length > 0
  );
}

function validateTopicsAndCount(topics, questionCount) {
  if (
    !Array.isArray(topics) ||
    topics.length === 0 ||
    topics.length > MAX_TOPICS ||
    !topics.every((t) => typeof t === "string" && t.length > 0)
  ) {
    return "Выберите хотя бы одну тему";
  }
  if (
    typeof questionCount !== "number" ||
    !Number.isInteger(questionCount) ||
    questionCount < MIN_QUESTIONS ||
    questionCount > MAX_QUESTIONS
  ) {
    return `Количество вопросов должно быть от ${MIN_QUESTIONS} до ${MAX_QUESTIONS}`;
  }
  return null;
}

function topicsKeyOf(topics, questionCount) {
  return `${[...topics].sort().join(",")}::${questionCount}`;
}

function serializeDuel(row, viewerId) {
  const isPlayer1 = row.player1_id === viewerId;
  const isPlayer2 = row.player2_id === viewerId;
  const myScore = isPlayer1 ? row.player1_score : isPlayer2 ? row.player2_score : null;
  const opponentScore = isPlayer1 ? row.player2_score : isPlayer2 ? row.player1_score : null;
  const myFinished = !!(isPlayer1 ? row.player1_finished_at : row.player2_finished_at);
  const opponentFinished = !!(isPlayer1 ? row.player2_finished_at : row.player1_finished_at);
  const opponentUsername = isPlayer1 ? row.player2_username : row.player1_username;

  let winner = null;
  if (row.status === "finished") {
    if (row.player1_score > row.player2_score) winner = "player1";
    else if (row.player2_score > row.player1_score) winner = "player2";
    else winner = "draw";
  }

  const myRatingBefore = isPlayer1 ? row.player1_rating_before : isPlayer2 ? row.player2_rating_before : null;
  const myRatingAfter = isPlayer1 ? row.player1_rating_after : isPlayer2 ? row.player2_rating_after : null;
  const opponentRatingBefore = isPlayer1 ? row.player2_rating_before : isPlayer2 ? row.player1_rating_before : null;
  const opponentRatingAfter = isPlayer1 ? row.player2_rating_after : isPlayer2 ? row.player1_rating_after : null;

  return {
    id: row.id,
    code: row.code,
    status: row.status,
    mode: row.mode,
    topics: JSON.parse(row.topics),
    questionCount: row.question_count,
    questions: JSON.parse(row.questions),
    createdAt: row.created_at,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    player1: { username: row.player1_username, score: row.player1_score, finished: !!row.player1_finished_at },
    player2: row.player2_id
      ? { username: row.player2_username, score: row.player2_score, finished: !!row.player2_finished_at }
      : null,
    isPlayer1,
    isPlayer2,
    myScore,
    opponentScore,
    myFinished,
    opponentFinished,
    opponentUsername: opponentUsername || null,
    winner,
    // "player1" / "player2" / null, только когда status === "finished" — исход для меня удобнее считать на фронте по winner + isPlayer1/2
    myRatingBefore,
    myRatingAfter,
    myRatingChange: myRatingBefore != null && myRatingAfter != null ? myRatingAfter - myRatingBefore : null,
    opponentRatingBefore,
    opponentRatingAfter,
  };
}

function getDuelRowOr404(id) {
  return db.prepare("SELECT * FROM duels WHERE id = ?").get(id);
}

// POST /api/v1/duels — создать дуэль по приглашению (комната с кодом)
export function createDuel(req, res) {
  const { topics, questionCount, questions } = req.body || {};

  const validationError = validateTopicsAndCount(topics, questionCount);
  if (validationError) return res.status(400).json({ error: validationError });

  if (!isValidQuestionRefs(questions, topics, questionCount)) {
    return res.status(400).json({ error: "Некорректный набор вопросов для дуэли" });
  }

  let code;
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateDuelCode();
    const exists = db.prepare("SELECT 1 FROM duels WHERE code = ?").get(candidate);
    if (!exists) {
      code = candidate;
      break;
    }
  }
  if (!code) {
    return res.status(500).json({ error: "Не удалось сгенерировать код приглашения, попробуйте ещё раз" });
  }

  const info = db
    .prepare(
      `INSERT INTO duels (code, status, mode, topics, question_count, questions, player1_id, player1_username)
       VALUES (?, 'waiting', 'invite', ?, ?, ?, ?, ?)`
    )
    .run(code, JSON.stringify(topics), questionCount, JSON.stringify(questions), req.user.id, req.user.username);

  const row = getDuelRowOr404(info.lastInsertRowid);
  res.status(201).json({ duel: serializeDuel(row, req.user.id) });
}

// POST /api/v1/duels/join — присоединиться к дуэли по коду приглашения
export function joinDuelByCode(req, res) {
  const { code } = req.body || {};
  if (typeof code !== "string" || !code.trim()) {
    return res.status(400).json({ error: "Укажите код приглашения" });
  }

  const row = db.prepare("SELECT * FROM duels WHERE code = ?").get(code.trim().toUpperCase());
  if (!row) {
    return res.status(404).json({ error: "Дуэль с таким кодом не найдена" });
  }
  if (row.player1_id === req.user.id) {
    return res.status(400).json({ error: "Нельзя присоединиться к своей же дуэли" });
  }
  if (row.status !== "waiting") {
    return res.status(409).json({ error: "Эта дуэль уже началась или завершена" });
  }

  db.prepare(
    `UPDATE duels SET player2_id = ?, player2_username = ?, status = 'active', started_at = datetime('now')
     WHERE id = ?`
  ).run(req.user.id, req.user.username, row.id);

  const updated = getDuelRowOr404(row.id);
  res.json({ duel: serializeDuel(updated, req.user.id) });
}

// POST /api/v1/duels/queue — встать в очередь случайного подбора соперника
export function joinQueue(req, res) {
  const { topics, questionCount, questions } = req.body || {};

  const validationError = validateTopicsAndCount(topics, questionCount);
  if (validationError) return res.status(400).json({ error: validationError });

  if (!isValidQuestionRefs(questions, topics, questionCount)) {
    return res.status(400).json({ error: "Некорректный набор вопросов для дуэли" });
  }

  // На всякий случай убираем зависшие записи этого пользователя
  db.prepare("DELETE FROM duel_queue WHERE user_id = ? AND duel_id IS NULL").run(req.user.id);

  const key = topicsKeyOf(topics, questionCount);
  const cutoff = new Date(Date.now() - QUEUE_TTL_MS).toISOString().replace("T", " ").slice(0, 19);

  const match = db
    .prepare(
      `SELECT * FROM duel_queue
       WHERE topics_key = ? AND duel_id IS NULL AND user_id != ? AND created_at >= ?
       ORDER BY created_at ASC LIMIT 1`
    )
    .get(key, req.user.id, cutoff);

  if (match) {
    let code;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateDuelCode();
      const exists = db.prepare("SELECT 1 FROM duels WHERE code = ?").get(candidate);
      if (!exists) {
        code = candidate;
        break;
      }
    }
    if (!code) {
      return res.status(500).json({ error: "Не удалось создать дуэль, попробуйте ещё раз" });
    }

    // Используем набор вопросов того, кто ждал в очереди дольше — чтобы у
    // обоих гарантированно был один и тот же список заданий.
    const info = db
      .prepare(
        `INSERT INTO duels
           (code, status, mode, topics, question_count, questions,
            player1_id, player1_username, player2_id, player2_username, started_at)
         VALUES (?, 'active', 'random', ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
      )
      .run(
        code,
        match.topics,
        match.question_count,
        match.questions,
        match.user_id,
        match.username,
        req.user.id,
        req.user.username
      );

    db.prepare("UPDATE duel_queue SET duel_id = ? WHERE id = ?").run(info.lastInsertRowid, match.id);

    const row = getDuelRowOr404(info.lastInsertRowid);
    return res.status(201).json({ status: "matched", duel: serializeDuel(row, req.user.id) });
  }

  const info = db
    .prepare(
      `INSERT INTO duel_queue (user_id, username, topics_key, topics, question_count, questions)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(req.user.id, req.user.username, key, JSON.stringify(topics), questionCount, JSON.stringify(questions));

  res.status(202).json({ status: "waiting", queueId: info.lastInsertRowid });
}

// GET /api/v1/duels/queue/:queueId — узнать, не нашёлся ли соперник
export function getQueueStatus(req, res) {
  const queueId = Number(req.params.queueId);
  const row = db.prepare("SELECT * FROM duel_queue WHERE id = ? AND user_id = ?").get(queueId, req.user.id);

  if (!row) {
    return res.status(404).json({ error: "Запись в очереди не найдена" });
  }

  if (row.duel_id) {
    const duel = getDuelRowOr404(row.duel_id);
    return res.json({ status: "matched", duel: serializeDuel(duel, req.user.id) });
  }

  res.json({ status: "waiting" });
}

// DELETE /api/v1/duels/queue/:queueId — выйти из очереди
export function leaveQueue(req, res) {
  const queueId = Number(req.params.queueId);
  db.prepare("DELETE FROM duel_queue WHERE id = ? AND user_id = ? AND duel_id IS NULL").run(
    queueId,
    req.user.id
  );
  res.json({ ok: true });
}

// GET /api/v1/duels/:id — состояние дуэли (для поллинга во время игры)
export function getDuel(req, res) {
  const id = Number(req.params.id);
  const row = getDuelRowOr404(id);
  if (!row) return res.status(404).json({ error: "Дуэль не найдена" });

  if (row.player1_id !== req.user.id && row.player2_id !== req.user.id) {
    return res.status(403).json({ error: "Это не ваша дуэль" });
  }

  res.json({ duel: serializeDuel(row, req.user.id) });
}

// POST /api/v1/duels/:id/finish — сдать результат своего прохождения
export function finishDuel(req, res) {
  const id = Number(req.params.id);
  const { score } = req.body || {};
  const row = getDuelRowOr404(id);
  if (!row) return res.status(404).json({ error: "Дуэль не найдена" });

  const isPlayer1 = row.player1_id === req.user.id;
  const isPlayer2 = row.player2_id === req.user.id;
  if (!isPlayer1 && !isPlayer2) {
    return res.status(403).json({ error: "Это не ваша дуэль" });
  }
  if (row.status !== "active") {
    return res.status(409).json({ error: "Дуэль ещё не началась или уже завершена" });
  }
  if (typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > row.question_count) {
    return res.status(400).json({ error: "Некорректный результат" });
  }
  if ((isPlayer1 && row.player1_finished_at) || (isPlayer2 && row.player2_finished_at)) {
    return res.status(409).json({ error: "Вы уже сдали результат этой дуэли" });
  }

  if (isPlayer1) {
    db.prepare("UPDATE duels SET player1_score = ?, player1_finished_at = datetime('now') WHERE id = ?").run(
      score,
      id
    );
  } else {
    db.prepare("UPDATE duels SET player2_score = ?, player2_finished_at = datetime('now') WHERE id = ?").run(
      score,
      id
    );
  }

  const updated = getDuelRowOr404(id);
  let newAchievements = [];

  if (updated.player1_finished_at && updated.player2_finished_at && updated.status === "active") {
    // Оба игрока сдали результат — засчитываем дуэль. Рейтинг (Эло) меняется
    // только для дуэлей со случайным соперником (mode === "random"). Дуэли
    // по коду приглашения (mode === "invite", обычно — с друзьями) в рейтинг
    // не идут: иначе можно было бы просто перекидываться победами с другом
    // и накручивать Эло. Победа/поражение всё равно попадают в статистику
    // побед и в достижения — не начисляется только рейтинг.
    const isRanked = updated.mode === "random";
    const player1 = db.prepare("SELECT id, rating FROM users WHERE id = ?").get(updated.player1_id);
    const player2 = db.prepare("SELECT id, rating FROM users WHERE id = ?").get(updated.player2_id);

    let player1RatingBefore = null;
    let player2RatingBefore = null;
    let player1RatingAfter = null;
    let player2RatingAfter = null;

    if (isRanked && player1 && player2) {
      player1RatingBefore = player1.rating;
      player2RatingBefore = player2.rating;

      const result = computeEloUpdate(
        player1.rating,
        player2.rating,
        updated.player1_score,
        updated.player2_score
      );
      player1RatingAfter = result.ratingA;
      player2RatingAfter = result.ratingB;

      db.prepare("UPDATE users SET rating = ? WHERE id = ?").run(player1RatingAfter, player1.id);
      db.prepare("UPDATE users SET rating = ? WHERE id = ?").run(player2RatingAfter, player2.id);
    }

    db.prepare(
      `UPDATE duels SET status = 'finished', finished_at = datetime('now'),
         player1_rating_before = ?, player2_rating_before = ?,
         player1_rating_after = ?, player2_rating_after = ?
       WHERE id = ?`
    ).run(player1RatingBefore, player2RatingBefore, player1RatingAfter, player2RatingAfter, id);

    // Дуэль засчитана — у обоих игроков могло что-то разблокироваться
    // (первая победа, первая дуэль, рейтинг и т.д.). Каждому — свой, отдельный
    // вызов, чтобы не потерять разблокировки второго игрока.
    const newAchievementsP1 = syncAchievements(updated.player1_id);
    const newAchievementsP2 = syncAchievements(updated.player2_id);
    newAchievements = isPlayer1 ? newAchievementsP1 : newAchievementsP2;
  }

  const finalRow = getDuelRowOr404(id);
  res.json({ duel: serializeDuel(finalRow, req.user.id), newAchievements });
}

// GET /api/v1/duels/mine — история последних дуэлей текущего пользователя
export function listMyDuels(req, res) {
  const rows = db
    .prepare(
      `SELECT * FROM duels WHERE player1_id = ? OR player2_id = ?
       ORDER BY created_at DESC LIMIT 20`
    )
    .all(req.user.id, req.user.id);

  res.json({ duels: rows.map((r) => serializeDuel(r, req.user.id)) });
}
