import { Link, NavLink } from "react-router";
import { LogOut, User, Swords, Trophy, BookOpen } from "lucide-react";
import { Button } from "./ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { Logo } from "./Logo";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/subjects/3", label: "Темы", icon: BookOpen },
  { to: "/duel", label: "Дуэли", icon: Swords },
  { to: "/leaderboard", label: "Лидеры", icon: Trophy },
];

/*
  Единая липкая шапка на всех страницах. Раньше логотип и виджет входа висели
  через `position: fixed` в углах и налезали на заголовки в синих шапках на
  телефоне — теперь это нормальный поток, а адаптив решается флексом.
*/
export function AppHeader() {
  const { user, isLoading, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-4">
        <Logo size="sm" />

        <nav className="ml-2 hidden items-center gap-1 md:flex">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">
          {/* Компактная навигация для узких экранов */}
          <nav className="flex items-center md:hidden">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                aria-label={label}
                className={({ isActive }) =>
                  `rounded-md p-1.5 transition-colors ${
                    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  }`
                }
              >
                <Icon size={18} />
              </NavLink>
            ))}
          </nav>

          {!isLoading && user && (
            <div className="flex items-center gap-1 rounded-full border border-border bg-card py-1 pl-3 pr-1 shadow-sm">
              <Link
                to="/profile"
                className="flex items-center gap-1.5 text-sm text-foreground"
                aria-label="Мой профиль"
              >
                <User size={15} className="text-primary" />
                <span className="hidden max-w-[10ch] truncate sm:inline">{user.username}</span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={logout}
                aria-label="Выйти"
              >
                <LogOut size={14} />
              </Button>
            </div>
          )}

          {!isLoading && !user && (
            <div className="flex items-center gap-1">
              {/* Узкий экран: одна кнопка «Войти». Широкий: вход + регистрация. */}
              <Button asChild size="sm" className="sm:hidden">
                <Link to="/login">Войти</Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to="/login">Войти</Link>
              </Button>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/register">Регистрация</Link>
              </Button>
            </div>
          )}

          <ThemeToggle />
        </div>
      </div>
      <div className="charge-rule h-px w-full" />
    </header>
  );
}
