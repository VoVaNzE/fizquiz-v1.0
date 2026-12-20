import { useState, FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { AlertCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";
import { Page } from "./Page";
import { useSeo } from "../lib/seo";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  useSeo({
    title: "Регистрация | FizQuiz",
    description:
      "Создайте бесплатный аккаунт FizQuiz, чтобы заниматься по темам ОГЭ по физике, вести серию и играть в дуэли.",
    path: "/register",
    noindex: true,
  });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [telegramCode, setTelegramCode] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Пароли не совпадают");
      return;
    }
    if (password.length < 6) {
      setError("Пароль должен быть не короче 6 символов");
      return;
    }

    setIsSubmitting(true);
    try {
      await register(username, password, telegramCode.trim() || undefined);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось зарегистрироваться");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Page>
      <div className="mx-auto flex w-full max-w-sm flex-col px-4 py-12 sm:py-16">
        <p className="eyebrow mb-3">Регистрация</p>
        <h1 className="mb-6">Заводим аккаунт</h1>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Создайте аккаунт</CardTitle>
            <CardDescription>
              Он нужен для занятий, серий, дуэлей и рейтинга.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="username">Имя пользователя</Label>
                <Input
                  id="username"
                  name="username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  maxLength={32}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  От 3 до 32 символов: латиница, кириллица, цифры, _ и -
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Повторите пароль</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telegramCode">Код от Telegram-бота (необязательно)</Label>
                <Input
                  id="telegramCode"
                  name="telegramCode"
                  value={telegramCode}
                  onChange={(e) => setTelegramCode(e.target.value.toUpperCase())}
                  maxLength={12}
                  placeholder="Например, AB12CD34"
                />
                <p className="text-xs text-muted-foreground">
                  Если писали боту /start до регистрации — вставьте код отсюда, и
                  уведомления сразу пойдут в тот же чат.
                </p>
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" size={16} />}
                Зарегистрироваться
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Уже есть аккаунт?{" "}
              <Link to="/login" className="text-primary hover:underline">
                Войти
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}
