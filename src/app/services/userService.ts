const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000";

export interface LeaderboardEntry {
  rank: number;
  id: number;
  username: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  totalDuels: number;
}

export interface TopicStat {
  topicKey: string;
  topicTitle: string;
  sessions: number;
  correct: number;
  total: number;
  accuracy: number;
}

export interface UserProfile {
  id: number;
  username: string;
  rating: number;
  memberSince: string;
  wins: number;
  losses: number;
  draws: number;
  totalDuels: number;
  winRate: number;
  rank: number;
  totalUsers: number;
  streak: number;
  longestStreak: number;
  totalSessions: number;
  bestTopic: TopicStat | null;
  worstTopic: TopicStat | null;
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

export async function fetchLeaderboard(
  token?: string | null
): Promise<{ leaderboard: LeaderboardEntry[]; viewerId: number | null }> {
  const response = await fetch(`${API_URL}/api/v1/users/leaderboard`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return parseResponse(response);
}

export async function fetchMyProfile(token: string): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/api/v1/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseResponse<{ profile: UserProfile }>(response);
  return data.profile;
}

export async function fetchProfileByUsername(username: string): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/api/v1/users/${encodeURIComponent(username)}`);
  const data = await parseResponse<{ profile: UserProfile }>(response);
  return data.profile;
}
