const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000";

export type ReportReason =
  | "wrong_answer"
  | "typo"
  | "image_broken"
  | "duplicate"
  | "other";

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  wrong_answer: "Неверный ответ",
  typo: "Опечатка в тексте задания",
  image_broken: "Не загружается картинка",
  duplicate: "Задание дублируется",
  other: "Другое",
};

export interface ReportPayload {
  reason: ReportReason;
  comment?: string;
  questionId?: string;
  questionText?: string;
  subjectName?: string;
  topicTitle?: string;
  pageUrl?: string;
}

export async function submitReport(payload: ReportPayload, token?: string | null): Promise<void> {
  const response = await fetch(`${API_URL}/api/v1/reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    // тело могло быть пустым
  }

  if (!response.ok) {
    throw new Error(data?.error || `Сервер вернул ошибку ${response.status}`);
  }
}
