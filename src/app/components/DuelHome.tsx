import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Page, PageHero, PageBody } from "./Page";
import { useSeo } from "../lib/seo";
import { AuthRequired } from "./AuthRequired";
import { useAuth } from "../context/AuthContext";
import { subjects } from "../data/subjects";
import { pickRandomDuelQuestions } from "../services/fipiService";
import {
  createInviteDuel,
  joinDuelByCode,
  joinRandomQueue,
  getQueueStatus,
  leaveQueue,
} from "../services/duelService";
import { Swords, Users, KeyRound, Loader2, X } from "lucide-react";
import { toast } from "sonner";

const physics = subjects.find((s) => s.id === 3)!;
const QUESTION_COUNT_OPTIONS = [5, 7, 10, 15];

export function DuelHome() {
  const navigate = useNavigate();
  const { code: codeFromUrl } = useParams();
  const { user, token, isLoading } = useAuth();

  useSeo({
    title: "Дуэли 1×1 по физике — ОГЭ | FizQuiz",
    description:
      "Соревнуйтесь 1×1 на заданиях ОГЭ по физике из открытого банка ФИПИ: случайный соперник или игра с другом по коду. Рейтинг по системе Эло.",
    path: "/duel",
  });

  const [selectedTopics, setSelectedTopics] = useState<string[]>(
    physics.topics.map((t) => t.questionsKey)
  );
  const [questionCount, setQuestionCount] = useState(7);
  const [joinCode, setJoinCode] = useState(codeFromUrl ? codeFromUrl.toUpperCase() : "");
  const [busy, setBusy] = useState<"create" | "join" | "queue" | null>(null);

  const [searching, setSearching] = useState(false);
  const queueIdRef = useRef<number | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const toggleTopic = (key: string) => {
    setSelectedTopics((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const stopSearching = async () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setSearching(false);
    if (queueIdRef.current && token) {
      await leaveQueue(token, queueIdRef.current).catch(() => {});
      queueIdRef.current = null;
    }
  };

  const handleCreateRoom = async () => {
    if (!token || selectedTopics.length === 0) return;
    setBusy("create");
    try {
      const questions = await pickRandomDuelQuestions(selectedTopics, questionCount);
      const duel = await createInviteDuel(token, selectedTopics, questions.length, questions);
      navigate(`/duel/${duel.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось создать комнату");
    } finally {
      setBusy(null);
    }
  };

  const handleFindOpponent = async () => {
    if (!token || selectedTopics.length === 0) return;
    setBusy("queue");
    try {
      const questions = await pickRandomDuelQuestions(selectedTopics, questionCount);
      const result = await joinRandomQueue(token, selectedTopics, questions.length, questions);
      if (result.status === "matched") {
        navigate(`/duel/${result.duel.id}`);
        return;
      }

      queueIdRef.current = result.queueId;
      setSearching(true);
      pollRef.current = setInterval(async () => {
        if (!queueIdRef.current) return;
        try {
          const status = await getQueueStatus(token, queueIdRef.current);
          if (status.status === "matched") {
            if (pollRef.current) clearInterval(pollRef.current);
            setSearching(false);
            navigate(`/duel/${status.duel.id}`);
          }
        } catch {
          // Просто попробуем на следующем тике
        }
      }, 2500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось начать поиск соперника");
    } finally {
      setBusy(null);
    }
  };

  const handleJoinByCode = async () => {
    if (!token || !joinCode.trim()) return;
    setBusy("join");
    try {
      const duel = await joinDuelByCode(token, joinCode.trim());
      navigate(`/duel/${duel.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось присоединиться");
    } finally {
      setBusy(null);
    }
  };

  const noTopics = selectedTopics.length === 0;

  return (
    <Page>
      <PageHero
        eyebrow="1 × 1 · в реальном времени"
        title="Дуэль по физике"
        description="Выберите темы и сразитесь с другом или случайным соперником — кто ответит верно на большее число заданий."
        icon={Swords}
        back={{ to: "/", label: "На главную" }}
      />

      <PageBody>
        {!isLoading && !user && (
          <AuthRequired what="Чтобы бросать вызовы и сохранять результаты дуэлей, войдите или создайте аккаунт." />
        )}

        {!isLoading && user && (
          <div className="flex flex-col gap-5">
            <Card className="gap-0 p-5 sm:p-6">
              <p className="eyebrow mb-3">Шаг 1</p>
              <h2 className="mb-4 text-lg">Выберите темы</h2>

              <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {physics.topics.map((topic) => (
                  <label
                    key={topic.id}
                    className="flex cursor-pointer select-none items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition-colors hover:border-primary/40 has-[:checked]:border-primary/60 has-[:checked]:bg-secondary/60"
                  >
                    <Checkbox
                      checked={selectedTopics.includes(topic.questionsKey)}
                      onCheckedChange={() => toggleTopic(topic.questionsKey)}
                    />
                    <span className="truncate">{topic.title}</span>
                  </label>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <Label htmlFor="question-count" className="whitespace-nowrap">
                  Число вопросов
                </Label>
                <Select
                  value={String(questionCount)}
                  onValueChange={(v) => setQuestionCount(Number(v))}
                >
                  <SelectTrigger id="question-count" className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_COUNT_OPTIONS.map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {noTopics && (
                <p className="mt-3 text-sm text-warning">Выберите хотя бы одну тему.</p>
              )}
            </Card>

            {searching ? (
              <Card className="items-center gap-2 p-8 text-center">
                <Loader2 className="animate-spin text-primary" size={30} />
                <p className="text-lg">Ищем соперника…</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Как только найдётся игрок с похожими темами, дуэль начнётся сама.
                </p>
                <Button variant="outline" onClick={stopSearching} className="mt-2">
                  <X size={16} />
                  Отменить поиск
                </Button>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Card className="gap-0 p-5 sm:p-6">
                  <div className="mb-2 flex items-center gap-2">
                    <Users size={18} className="text-primary" />
                    <h3 className="text-base">Случайный соперник</h3>
                  </div>
                  <p className="mb-4 flex-1 text-sm text-muted-foreground">
                    Встаньте в очередь — дуэль начнётся, как только найдётся игрок с такими же темами.
                  </p>
                  <Button
                    onClick={handleFindOpponent}
                    disabled={noTopics || busy !== null}
                    className="w-full"
                  >
                    {busy === "queue" && <Loader2 className="animate-spin" size={16} />}
                    Найти соперника
                  </Button>
                </Card>

                <Card className="gap-0 p-5 sm:p-6">
                  <div className="mb-2 flex items-center gap-2">
                    <Swords size={18} className="text-primary" />
                    <h3 className="text-base">Пригласить друга</h3>
                  </div>
                  <p className="mb-4 flex-1 text-sm text-muted-foreground">
                    Создайте комнату и поделитесь кодом — соперник войдёт по нему.
                  </p>
                  <Button
                    onClick={handleCreateRoom}
                    disabled={noTopics || busy !== null}
                    className="w-full"
                  >
                    {busy === "create" && <Loader2 className="animate-spin" size={16} />}
                    Создать комнату
                  </Button>
                </Card>
              </div>
            )}

            {!searching && (
              <Card className="gap-0 p-5 sm:p-6">
                <div className="mb-3 flex items-center gap-2">
                  <KeyRound size={18} className="text-primary" />
                  <h3 className="text-base">Есть код приглашения?</h3>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    placeholder="Например, K7QX9M"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="uppercase tracking-widest"
                    maxLength={8}
                  />
                  <Button
                    variant="outline"
                    onClick={handleJoinByCode}
                    disabled={!joinCode.trim() || busy !== null}
                    className="shrink-0"
                  >
                    {busy === "join" && <Loader2 className="animate-spin" size={16} />}
                    Войти в комнату
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </PageBody>
    </Page>
  );
}
