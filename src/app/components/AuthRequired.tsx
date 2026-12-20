import { Link } from "react-router";
import { Lock } from "lucide-react";
import { Button } from "./ui/button";

/* Заглушка для разделов, доступных только после входа. */
export function AuthRequired({ what }: { what: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
      <span className="mx-auto mb-4 inline-flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
        <Lock size={22} />
      </span>
      <h2 className="mb-2 text-xl">Нужен аккаунт</h2>
      <p className="mb-6 text-sm text-muted-foreground">{what}</p>
      <div className="flex justify-center gap-3">
        <Button asChild variant="outline">
          <Link to="/login">Войти</Link>
        </Button>
        <Button asChild>
          <Link to="/register">Регистрация</Link>
        </Button>
      </div>
    </div>
  );
}
