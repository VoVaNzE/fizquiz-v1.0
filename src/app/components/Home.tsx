import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button } from "./ui/button";
import {
  Swords,
  Trophy,
  BookOpen,
  Target,
  Flame,
  Send,
  Award,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { Page } from "./Page";
import { PhysicsIntro } from "./PhysicsIntro";
import { useSeo } from "../lib/seo";
import { useAuth } from "../context/AuthContext";
import { fetchMyProfile, UserProfile } from "../services/userService";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Теория по темам",
    description: "Конспекты и разбор по всем темам ОГЭ — от кинематики до оптики.",
    href: "/subjects/3",
  },
  {
    icon: Target,
    title: "Занятия с автопроверкой",
    description:
      "Тренировочный вариант по любой теме: впишите число или выберите ответ — проверка сразу.",
    href: "/subjects/3",
  },
  {
    icon: Swords,
    title: "Дуэли 1×1",
    description: "Соревнуйтесь с другими учениками в реальном времени на одинаковых заданиях.",
    href: "/duel",
  },
  {
    icon: Flame,
    title: "Серия занятий",
    description: "Считаем дни подряд с занятиями и показываем сильные и слабые темы в профиле.",
    href: "/profile",
  },
  {
    icon: Send,
    title: "Напоминания в Telegram",
    description: "Привяжите бота — будет писать о занятиях и напоминать, если серия под угрозой.",
    href: "/profile",
  },
  {
    icon: Award,
    title: "Достижения",
    description: "Открывайте награды за занятия, серии, дуэли и точность по темам.",
    href: "/profile",
  },
  {
    icon: Trophy,
    title: "Таблица лидеров",
    description: "Рейтинг по итогам дуэлей — смотрите, как вы выглядите на фоне остальных.",
    href: "/leaderboard",
  },
];

export function Home() {
  const { user, token } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useSeo({
    title: "FizQuiz — подготовка к ОГЭ по физике: теория, задания ФИПИ, тренажёр",
    description:
      "Бесплатная платформа для подготовки к ОГЭ по физике: теория по всем темам, задания из открытого банка ФИПИ с ответами, тренажёр с автопроверкой и дуэли 1×1.",
    path: "/",
  });

  useEffect(() => {
    if (!token) {
      setProfile(null);
      return;
    }
    setProfileLoading(true);
    fetchMyProfile(token)
      .then(setProfile)
      .catch(() => setProfile(null))
      .finally(() => setProfileLoading(false));
  }, [token]);

  return (
    <Page>
      {/* Hero — тезис страницы */}
      <section className="hero-band overflow-hidden">
        <PhysicsIntro />
        <div className="intro-stagger relative z-10 mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="eyebrow eyebrow--on-brand mb-5">ОГЭ · физика · формат квиза</p>

          {user ? (
            <>
              <h1 className="max-w-3xl text-white">
                С возвращением, {user.username}.
              </h1>
              <p className="mt-4 max-w-xl text-base text-white/85 sm:text-lg">
                Продолжайте подготовку — теория, занятия с автопроверкой и дуэли на месте.
              </p>
              <div className="mt-5 h-7">
                {profileLoading ? (
                  <Loader2 className="animate-spin text-white/70" size={20} />
                ) : (
                  profile && (
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm text-white">
                      <Flame size={16} />
                      {profile.streak > 0
                        ? `${profile.streak} ${profile.streak === 1 ? "день" : "дней"} подряд с занятиями`
                        : "Серия пока не начата — займитесь сегодня"}
                    </span>
                  )
                )}
              </div>
            </>
          ) : (
            <>
              <h1 className="max-w-3xl text-4xl text-white sm:text-6xl">
                Физика? Квиз?{" "}
                <span className="whitespace-nowrap text-white/70">FizQuiz.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base text-white/85 sm:text-lg">
                Готовимся к ОГЭ по физике короткими квизами: теория по темам, занятия
                с мгновенной проверкой и дуэли 1×1.
              </p>
            </>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button
              asChild
              size="lg"
              className="bg-white text-primary hover:bg-white/90 sm:w-auto"
            >
              <Link to="/subjects/3">
                Начать подготовку
                <ArrowRight size={18} />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link to="/duel">
                <Swords size={18} />
                Дуэль 1×1
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link to="/leaderboard">
                <Trophy size={18} />
                Таблица лидеров
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Возможности */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
        <p className="eyebrow mb-3">Что внутри</p>
        <h2 className="mb-8 max-w-xl">Всё для подготовки — в одном месте</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, href }) => (
            <Link
              key={title}
              to={href}
              className="group flex flex-col rounded-xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:-translate-y-0.5"
            >
              <span className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <Icon size={20} />
              </span>
              <h3 className="mb-1.5 text-base">{title}</h3>
              <p className="text-sm text-muted-foreground">{description}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm text-primary opacity-0 transition-opacity group-hover:opacity-100">
                Открыть <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* О платформе */}
      <section className="mx-auto max-w-3xl px-4 pb-20">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
          <p className="eyebrow mb-3">О платформе</p>
          <h2 className="mb-4">Учебник, который не усыпляет</h2>
          <div className="space-y-3 text-muted-foreground">
            <p>
              FizQuiz сделан для девятиклассников, которые готовятся к ОГЭ по физике.
              Название неспроста: физика здесь подаётся короткими квизами, а не лекциями.
            </p>
            <p>
              В каждой теме — подробная теория и практика с заданиями из открытого банка
              ФИПИ, чтобы закрепить материал и привыкнуть к формату экзамена.
            </p>
          </div>
          <Button asChild className="mt-6">
            <Link to="/subjects/3">
              К темам физики
              <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
      </section>
    </Page>
  );
}
