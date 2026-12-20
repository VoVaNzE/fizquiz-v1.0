const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

// Экранируем спецсимволы MarkdownV2, иначе Telegram вернёт ошибку
// на любом "." "-" "(" и т.д. внутри текста вопроса/комментария.
const MD_ESCAPE_RE = /[_*[\]()~`>#+\-=|{}.!\\]/g;
function escapeMarkdown(text) {
  return String(text ?? "").replace(MD_ESCAPE_RE, (ch) => `\\${ch}`);
}

function truncate(text, max = 600) {
  const str = String(text ?? "");
  return str.length > max ? `${str.slice(0, max)}…` : str;
}

// Формирует и отправляет сообщение о репорте в Telegram-чат/канал.
// Бросает исключение, если бот не настроен или Telegram ответил ошибкой —
// это ловится в контроллере.
export async function sendReportToTelegram(report) {
  if (!BOT_TOKEN || !CHAT_ID) {
    throw new Error(
      "Telegram-бот не настроен: заполните TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в .env"
    );
  }

  const lines = [
    "🚩 *Новый репорт об ошибке*",
    "",
    `*Причина:* ${escapeMarkdown(report.reasonLabel)}`,
    report.subjectName ? `*Предмет:* ${escapeMarkdown(report.subjectName)}` : null,
    report.topicTitle ? `*Тема:* ${escapeMarkdown(report.topicTitle)}` : null,
    report.questionId ? `*ID задания:* ${escapeMarkdown(report.questionId)}` : null,
    report.questionText
      ? `*Текст задания:* ${escapeMarkdown(truncate(report.questionText, 400))}`
      : null,
    report.comment ? `*Комментарий:*\n${escapeMarkdown(truncate(report.comment, 800))}` : null,
    report.username ? `*Пользователь:* ${escapeMarkdown(report.username)}` : "*Пользователь:* анонимно",
    report.pageUrl ? `*Страница:* ${escapeMarkdown(report.pageUrl)}` : null,
  ].filter(Boolean);

  const text = lines.join("\n");

  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text,
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Telegram API вернул ошибку ${response.status}: ${body}`);
  }
}
