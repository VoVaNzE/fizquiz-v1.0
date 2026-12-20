const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000";

export interface PracticeSessionRecord {
  id: number;
  subjectName: string;
  topicKey: string;
  topicTitle: string;
  questionCount: number;
  correctCount: number;
  createdAt: string;
}

async function parseResponse<T>(response: Response): Promise<T> {
  let data: any = null;
  try {
    data = await response.json();
  } catch {
    // тело могло быть пустым
  }
  if (!response.ok) {
    throw new Error(data?.error || `Сервер вернул ошибку ${response.status}`);
  }
  return data as T;
}

export interface NewAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
}

// Записывает пройденное занятие (тренировочный вариант по теме) и
// возвращает обновлённый счётчик занятий подряд + новые достижения (если
// что-то разблокировалось этим занятием).
export async function submitSession(
  token: string,
  params: {
    subjectId: number;
    subjectName: string;
    topicKey: string;
    topicTitle: string;
    questionCount: number;
    correctCount: number;
  }
): Promise<{ streak: number; newAchievements: NewAchievement[] }> {
  const response = await fetch(`${API_URL}/api/v1/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(params),
  });
  return parseResponse(response);
}

export async function fetchStreak(token: string): Promise<{ streak: number; longestStreak: number }> {
  const response = await fetch(`${API_URL}/api/v1/sessions/streak`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseResponse(response);
}

export async function fetchMySessions(token: string): Promise<PracticeSessionRecord[]> {
  const response = await fetch(`${API_URL}/api/v1/sessions/mine`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseResponse<{ sessions: PracticeSessionRecord[] }>(response);
  return data.sessions;
}
