import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { AuthUser, fetchMe, loginRequest, registerRequest } from "../services/authService";

const TOKEN_STORAGE_KEY = "oge_auth_token";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, telegramCode?: string) => Promise<{ telegramLinked: boolean }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [isLoading, setIsLoading] = useState(true);

  // При загрузке приложения проверяем, валиден ли сохранённый токен
  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    fetchMe(token)
      .then(({ user }) => setUser(user))
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, [token]);

  const login = async (username: string, password: string) => {
    const { token, user } = await loginRequest(username, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setToken(token);
    setUser(user);
  };

  const register = async (username: string, password: string, telegramCode?: string) => {
    const { token, user, telegramLinked } = await registerRequest(username, password, telegramCode);
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setToken(token);
    setUser(user);
    return { telegramLinked: !!telegramLinked };
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth должен использоваться внутри <AuthProvider>");
  return ctx;
}
