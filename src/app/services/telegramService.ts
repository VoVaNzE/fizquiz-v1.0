const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000";

export interface TelegramStatus {
  linked: boolean;
  telegramUsername: string | null;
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

export async function fetchTelegramStatus(token: string): Promise<TelegramStatus> {
  const response = await fetch(`${API_URL}/api/v1/telegram/status`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseResponse(response);
}

export async function requestLinkCode(token: string): Promise<{ code: string; expiresInMinutes: number }> {
  const response = await fetch(`${API_URL}/api/v1/telegram/link-code`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseResponse(response);
}

export async function unlinkTelegram(token: string): Promise<{ ok: true }> {
  const response = await fetch(`${API_URL}/api/v1/telegram/link`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseResponse(response);
}
