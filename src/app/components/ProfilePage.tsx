import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Page, PageHero, PageBody } from "./Page";
import { useSeo } from "../lib/seo";
import { AuthRequired } from "./AuthRequired";
import { useAuth } from "../context/AuthContext";
import { fetchMyProfile, fetchProfileByUsername, UserProfile } from "../services/userService";
import { listMyDuels, Duel } from "../services/duelService";
import { fetchTelegramStatus, requestLinkCode, unlinkTelegram } from "../services/telegramService";
import { AchievementsCard } from "./AchievementsCard";
import {
  User,
  Loader2,
  AlertCircle,
  Trophy,
  Swords,
  TrendingUp,
  Flame,
  Target,
  Send,
  Copy,
  Check,
} from "lucide-react";

function StatBox({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-4 text-center">
      <p className={`stat-num text-2xl ${accent || "text-foreground"}`}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function duelOutcome(duel: Duel): "win" | "loss" | "draw" | "pending" {
  if (duel.status !== "finished") return "pending";
  const myRole = duel.isPlayer1 ? "player1" : "player2";
  if (duel.winner === "draw") return "draw";
  return duel.winner === myRole ? "win" : "loss";
}

function TelegramLinkCard({ token }: { token: string }) {
  const [linked, setLinked] = useState<boolean | null>(null);
  const [telegramUsername, setTelegramUsername] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchTelegramStatus(token)
      .then((status) => {
        setLinked(status.linked);
        setTelegramUsername(status.telegramUsername);
      })
      .catch(() => setLinked(false));
  }, [token]);

  const getCode = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await requestLinkCode(token);
      setCode(result.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось получить код");
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // копирование не критично — код виден на экране
    }
  };

  const disconnect = async () => {
    setBusy(true);
    setError("");
    try {
      await unlinkTelegram(token);
      setLinked(false);
      setTelegramUsername(null);
      setCode(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось отвязать Telegram");
    } finally {
      setBusy(false);
    }
  };

  if (linked === null) return null;

  return (
    <Card className="gap-0 p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
          <Send size={18} />
        </span>
        <div>
          <h3 className="text-base">Telegram</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {linked
              ? `Привязан${telegramUsername ? ` — @${telegramUsername}` : ""}. Присылаю уведомления о занятиях и напоминания о серии.`
              : "Привяжите Telegram, чтобы получать напоминания о занятиях и серии — как в Duolingo."}
          </p>
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-warning">{error}</p>}

      {linked ? (
        <Button variant="outline" onClick={disconnect} disabled={busy}>
          {busy && <Loader2 className="animate-spin" size={14} />}
          Отвязать
        </Button>
      ) : code ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="stat-num rounded-lg bg-secondary px-4 py-2 text-2xl tracking-[0.2em] text-primary">
              {code}
            </span>
            <Button variant="outline" size="icon" onClick={copyCode} aria-label="Скопировать код">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Откройте бота в Telegram и пришлите: <span className="font-mono">/link {code}</span>
            <br />
            Код действует 15 минут.
          </p>
        </div>
      ) : (
        <Button onClick={getCode} disabled={busy}>
          {busy && <Loader2 className="animate-spin" size={14} />}
          Привязать Telegram
        </Button>
      )}
    </Card>
  );
}

export function ProfilePage() {
  const { username: usernameParam } = useParams();
  const { user, token, isLoading: authLoading } = useAuth();

  const isOwnProfile = !usernameParam || (!!user && usernameParam === user.username);

  useSeo({
    title: usernameParam ? `${usernameParam} — профиль игрока | FizQuiz` : "Мой профиль | FizQuiz",
    path: usernameParam ? `/profile/${usernameParam}` : "/profile",
    noindex: true,
  });

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [duels, setDuels] = useState<Duel[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (usernameParam && !isOwnProfile) {
      fetchProfileByUsername(usernameParam)
        .then(setProfile)
        .catch((err) =>
          setError(err instanceof Error ? err.message : "Не удалось загрузить профиль")
        );
      return;
    }

    if (!token) return;
    fetchMyProfile(token)
      .then(setProfile)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Не удалось загрузить профиль")
      );
    listMyDuels(token)
      .then(setDuels)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, token, usernameParam]);

  if (!authLoading && !user && isOwnProfile) {
    return (
      <Page>
        <PageBody>
          <AuthRequired what="Войдите или создайте аккаунт, чтобы увидеть свой рейтинг и статистику." />
        </PageBody>
      </Page>
    );
  }

  return (
    <Page>
      <PageHero
        eyebrow={isOwnProfile ? "Ваш профиль" : "Профиль игрока"}
        title={profile ? profile.username : "Профиль"}
        description="Рейтинг, статистика побед, серия занятий и история дуэлей."
        icon={User}
        back={{ to: "/duel", label: "К дуэлям" }}
      />

      <PageBody>
        {error && (
          <Card className="items-center gap-3 p-8 text-center">
            <AlertCircle className="text-warning" size={28} />
            <p className="text-sm text-muted-foreground">{error}</p>
          </Card>
        )}

        {!error && !profile && (
          <Card className="items-center p-10">
            <Loader2 className="animate-spin text-primary" size={26} />
          </Card>
        )}

        {!error && profile && (
          <div className="flex flex-col gap-5">
            <Card className="gap-0 p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <Trophy size={24} />
                </span>
                <div>
                  <p className="stat-num text-3xl">{profile.rating}</p>
                  <p className="text-sm text-muted-foreground">
                    очков рейтинга · место {profile.rank} из {profile.totalUsers}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatBox label="Побед" value={profile.wins} accent="text-success" />
                <StatBox label="Ничьих" value={profile.draws} />
                <StatBox label="Поражений" value={profile.losses} accent="text-destructive" />
                <StatBox
                  label="% побед"
                  value={profile.totalDuels > 0 ? `${profile.winRate}%` : "—"}
                  accent="text-primary"
                />
              </div>
            </Card>

            <Card className="gap-0 p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-streak/15 text-streak">
                  <Flame size={24} />
                </span>
                <div>
                  <p className="stat-num text-3xl">{profile.streak}</p>
                  <p className="text-sm text-muted-foreground">
                    {profile.streak > 0 ? "дней подряд с занятиями" : "начните заниматься сегодня"}
                    {profile.longestStreak > profile.streak && (
                      <> · лучшая серия: {profile.longestStreak} дн.</>
                    )}
                  </p>
                </div>
              </div>

              {profile.totalSessions === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Пройдите первое занятие по любой теме — здесь появится статистика по темам.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {profile.bestTopic && (
                    <div className="rounded-xl border-2 border-success/50 bg-success/5 p-4">
                      <div className="mb-1 flex items-center gap-1.5 text-xs text-success">
                        <Target size={13} />
                        Сильнее всего
                      </div>
                      <p className="text-base">{profile.bestTopic.topicTitle}</p>
                      <p className="text-sm text-muted-foreground">
                        {profile.bestTopic.accuracy}% верных ·{" "}
                        {profile.bestTopic.sessions}{" "}
                        {profile.bestTopic.sessions === 1 ? "занятие" : "занятий"}
                      </p>
                    </div>
                  )}
                  {profile.worstTopic && (
                    <div className="rounded-xl border-2 border-warning/50 bg-warning/5 p-4">
                      <div className="mb-1 flex items-center gap-1.5 text-xs text-warning">
                        <Target size={13} />
                        Стоит подтянуть
                      </div>
                      <p className="text-base">{profile.worstTopic.topicTitle}</p>
                      <p className="text-sm text-muted-foreground">
                        {profile.worstTopic.accuracy}% верных ·{" "}
                        {profile.worstTopic.sessions}{" "}
                        {profile.worstTopic.sessions === 1 ? "занятие" : "занятий"}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </Card>

            {isOwnProfile && token && <AchievementsCard token={token} />}
            {!isOwnProfile && profile && <AchievementsCard username={profile.username} />}

            {isOwnProfile && token && <TelegramLinkCard token={token} />}

            {isOwnProfile && duels && duels.length > 0 && (
              <Card className="gap-0 p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                  <Swords size={18} className="text-primary" />
                  <h3 className="text-base">Последние дуэли</h3>
                </div>
                <div className="flex flex-col divide-y divide-border">
                  {duels.map((duel) => {
                    const outcome = duelOutcome(duel);
                    return (
                      <div
                        key={duel.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate">
                            {duel.status === "finished"
                              ? `vs ${duel.opponentUsername || "соперник"}`
                              : "Дуэль не завершена"}
                          </span>
                          {duel.status === "finished" && (
                            <span className="text-xs tabular-nums text-muted-foreground">
                              {duel.myScore} : {duel.opponentScore} из {duel.questionCount}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          {outcome !== "pending" && (
                            <span
                              className={
                                outcome === "win"
                                  ? "text-success"
                                  : outcome === "loss"
                                  ? "text-destructive"
                                  : "text-muted-foreground"
                              }
                            >
                              {outcome === "win"
                                ? "Победа"
                                : outcome === "loss"
                                ? "Поражение"
                                : "Ничья"}
                            </span>
                          )}
                          {duel.myRatingChange != null && (
                            <span
                              className={`flex items-center gap-1 tabular-nums ${
                                duel.myRatingChange > 0
                                  ? "text-success"
                                  : duel.myRatingChange < 0
                                  ? "text-destructive"
                                  : "text-muted-foreground"
                              }`}
                            >
                              <TrendingUp size={14} />
                              {duel.myRatingChange > 0 ? "+" : ""}
                              {duel.myRatingChange}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>
        )}
      </PageBody>
    </Page>
  );
}
