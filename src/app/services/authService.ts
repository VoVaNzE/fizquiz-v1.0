// URL сервера авторизации (см. server/README.md).
// Задайте в .env файле: VITE_API_URL=http://localhost:4000
const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000";

export interface AuthUser {
  id: number;
  username: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
  telegramLinked?: boolean;
}

async function parseResponse<T>(response: Response): Promise<T> {
  let data: any = null;
  try {
    data = await response.json();
  } catch {
    // тело могло быть пустым
  }

  if (!response.ok) {
    const message = data?.error || `Сервер вернул ошибку ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

export async function registerRequest(
  username: string,
  password: string,
  telegramCode?: string
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, telegramCode: telegramCode || undefined }),
  });
  return parseResponse<AuthResponse>(response);
}

export async function loginRequest(username: string, password: string): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return parseResponse<AuthResponse>(response);
}

export async function fetchMe(token: string): Promise<{ user: AuthUser }> {
  const response = await fetch(`${API_URL}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseResponse<{ user: AuthUser }>(response);
}
