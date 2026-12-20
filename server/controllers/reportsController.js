import { sendReportToTelegram } from "../services/telegram.js";

export const REPORT_REASONS = {
  wrong_answer: "Неверный ответ",
  typo: "Опечатка в тексте задания",
  image_broken: "Не загружается картинка",
  duplicate: "Задание дублируется",
  other: "Другое",
};

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

export async function createReport(req, res) {
  const {
    reason,
    comment,
    questionId,
    questionText,
    subjectName,
    topicTitle,
    pageUrl,
  } = req.body || {};

  if (!isNonEmptyString(reason) || !REPORT_REASONS[reason]) {
    return res.status(400).json({
      error: "Укажите причину репорта из списка",
    });
  }

  if (comment !== undefined && typeof comment !== "string") {
    return res.status(400).json({ error: "Комментарий должен быть строкой" });
  }

  if (comment && comment.length > 2000) {
    return res.status(400).json({ error: "Комментарий слишком длинный (максимум 2000 символов)" });
  }

  // req.user есть, только если запрос пришёл с валидным токеном
  // (см. middleware/auth.js -> optionalAuth). Анонимные репорты тоже разрешены.
  const username = req.user?.username;

  try {
    await sendReportToTelegram({
      reasonLabel: REPORT_REASONS[reason],
      comment: comment?.trim() || "",
      questionId: isNonEmptyString(questionId) ? questionId : "",
      questionText: isNonEmptyString(questionText) ? questionText : "",
      subjectName: isNonEmptyString(subjectName) ? subjectName : "",
      topicTitle: isNonEmptyString(topicTitle) ? topicTitle : "",
      pageUrl: isNonEmptyString(pageUrl) ? pageUrl : "",
      username,
    });
  } catch (err) {
    console.error("Не удалось отправить репорт в Telegram:", err.message);
    return res.status(502).json({
      error: "Не удалось отправить репорт. Попробуйте ещё раз чуть позже.",
    });
  }

  res.status(201).json({ ok: true });
}
