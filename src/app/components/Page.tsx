import { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowLeft, LucideIcon } from "lucide-react";
import { AppHeader } from "./AppHeader";

/* Каркас страницы: липкая шапка + основной контент на фоне-поверхности. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <AppHeader />
      <main className="flex-1">{children}</main>
    </div>
  );
}

/*
  Шапка раздела с фоном-миллиметровкой. Заменяет разнородные `bg-blue-600`
  блоки и ручные кнопки «назад» на каждой странице.
*/
export function PageHero({
  eyebrow,
  title,
  description,
  icon: Icon,
  back,
  size = "md",
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  back?: { to: string; label: string };
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
}) {
  const max = size === "sm" ? "max-w-2xl" : size === "lg" ? "max-w-5xl" : "max-w-3xl";
  return (
    <div className="hero-band">
      <div className={`mx-auto ${max} px-4 py-8 sm:py-12`}>
        {back && (
          <div className="mb-6">
            <Link
              to={back.to}
              className="inline-flex items-center gap-1.5 rounded-md text-sm text-white/80 transition-colors hover:text-white"
            >
              <ArrowLeft size={16} />
              {back.label}
            </Link>
          </div>
        )}

        {eyebrow && <p className="eyebrow eyebrow--on-brand mb-3">{eyebrow}</p>}

        <div className="flex items-start gap-3 sm:gap-4">
          {Icon && (
            <span className="mt-1 hidden rounded-xl bg-white/15 p-2.5 sm:inline-flex">
              <Icon size={26} />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-white">{title}</h1>
            {description && (
              <p className="mt-2 max-w-2xl text-sm text-white/85 sm:text-base">{description}</p>
            )}
          </div>
        </div>

        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}

/* Контейнер контента под шапкой. */
export function PageBody({
  children,
  size = "md",
  className = "",
}: {
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const max = size === "sm" ? "max-w-2xl" : size === "lg" ? "max-w-5xl" : "max-w-3xl";
  return (
    <div className={`mx-auto w-full ${max} px-4 py-8 sm:py-10 ${className}`}>{children}</div>
  );
}
