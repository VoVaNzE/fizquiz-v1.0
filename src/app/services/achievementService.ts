const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface AchievementsResponse {
  achievements: Achievement[];
  unlockedCount: number;
  totalCount: number;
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

export async function fetchMyAchievements(token: string): Promise<AchievementsResponse> {
  const response = await fetch(`${API_URL}/api/v1/achievements/mine`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseResponse(response);
}

export async function fetchAchievementsByUsername(username: string): Promise<AchievementsResponse> {
  const response = await fetch(`${API_URL}/api/v1/achievements/${encodeURIComponent(username)}`);
  return parseResponse(response);
}

// Общий способ показать тост о новом достижении — вызывается и после
// занятия, и после дуэли (см. sonner toast в обоих компонентах).
export function announceNewAchievements(
  achievements: { title: string; description: string }[],
  toastFn: (message: string, opts?: { description?: string }) => void
) {
  for (const a of achievements) {
    toastFn(`🏆 Новое достижение: ${a.title}`, { description: a.description });
  }
}
