import { DuelQuestionRef } from "./fipiService";

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000";

export interface DuelPlayerState {
  username: string;
  score: number | null;
  finished: boolean;
}

export interface Duel {
  id: number;
  code: string;
  status: "waiting" | "active" | "finished";
  mode: "invite" | "random";
  topics: string[];
  questionCount: number;
  questions: DuelQuestionRef[];
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  player1: DuelPlayerState;
  player2: DuelPlayerState | null;
  isPlayer1: boolean;
  isPlayer2: boolean;
  myScore: number | null;
  opponentScore: number | null;
  myFinished: boolean;
  opponentFinished: boolean;
  opponentUsername: string | null;
  winner: "player1" | "player2" | "draw" | null;
  myRatingBefore: number | null;
  myRatingAfter: number | null;
  myRatingChange: number | null;
  opponentRatingBefore: number | null;
  opponentRatingAfter: number | null;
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

function authHeaders(token: string): HeadersInit {
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

export async function createInviteDuel(
  token: string,
  topics: string[],
  questionCount: number,
  questions: DuelQuestionRef[]
): Promise<Duel> {
  const response = await fetch(`${API_URL}/api/v1/duels`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ topics, questionCount, questions }),
  });
  const data = await parseResponse<{ duel: Duel }>(response);
  return data.duel;
}

export async function joinDuelByCode(token: string, code: string): Promise<Duel> {
  const response = await fetch(`${API_URL}/api/v1/duels/join`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ code }),
  });
  const data = await parseResponse<{ duel: Duel }>(response);
  return data.duel;
}

export async function joinRandomQueue(
  token: string,
  topics: string[],
  questionCount: number,
  questions: DuelQuestionRef[]
): Promise<{ status: "waiting"; queueId: number } | { status: "matched"; duel: Duel }> {
  const response = await fetch(`${API_URL}/api/v1/duels/queue`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ topics, questionCount, questions }),
  });
  return parseResponse(response);
}

export async function getQueueStatus(
  token: string,
  queueId: number
): Promise<{ status: "waiting" } | { status: "matched"; duel: Duel }> {
  const response = await fetch(`${API_URL}/api/v1/duels/queue/${queueId}`, {
    headers: authHeaders(token),
  });
  return parseResponse(response);
}

export async function leaveQueue(token: string, queueId: number): Promise<void> {
  await fetch(`${API_URL}/api/v1/duels/queue/${queueId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export async function getDuel(token: string, id: number | string): Promise<Duel> {
  const response = await fetch(`${API_URL}/api/v1/duels/${id}`, {
    headers: authHeaders(token),
  });
  const data = await parseResponse<{ duel: Duel }>(response);
  return data.duel;
}

export interface NewAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export async function finishDuel(
  token: string,
  id: number | string,
  score: number
): Promise<{ duel: Duel; newAchievements: NewAchievement[] }> {
  const response = await fetch(`${API_URL}/api/v1/duels/${id}/finish`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ score }),
  });
  return parseResponse<{ duel: Duel; newAchievements: NewAchievement[] }>(response);
}

export async function listMyDuels(token: string): Promise<Duel[]> {
  const response = await fetch(`${API_URL}/api/v1/duels/mine`, {
    headers: authHeaders(token),
  });
  const data = await parseResponse<{ duels: Duel[] }>(response);
  return data.duels;
}
