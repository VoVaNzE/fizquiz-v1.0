// Простой расчёт рейтинга Эло для дуэлей 1×1.
// Стартовый рейтинг новых пользователей — 1000 (см. db.js, users.rating DEFAULT 1000).

const K_FACTOR = 32;

/**
 * Считает новые рейтинги двух игроков после завершённой дуэли.
 * @param {number} ratingA текущий рейтинг игрока A
 * @param {number} ratingB текущий рейтинг игрока B
 * @param {number} scoreA результат (кол-во верных ответов) игрока A
 * @param {number} scoreB результат (кол-во верных ответов) игрока B
 * @returns {{ ratingA: number, ratingB: number }} новые (округлённые) рейтинги
 */
export function computeEloUpdate(ratingA, ratingB, scoreA, scoreB) {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  const expectedB = 1 - expectedA;

  let actualA;
  if (scoreA > scoreB) actualA = 1;
  else if (scoreA < scoreB) actualA = 0;
  else actualA = 0.5;
  const actualB = 1 - actualA;

  const ratingA_after = Math.round(ratingA + K_FACTOR * (actualA - expectedA));
  const ratingB_after = Math.round(ratingB + K_FACTOR * (actualB - expectedB));

  return { ratingA: ratingA_after, ratingB: ratingB_after };
}
