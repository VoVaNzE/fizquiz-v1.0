import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Page, PageHero, PageBody } from "./Page";
import { AuthRequired } from "./AuthRequired";
import { SolverTools } from "./tools/SolverTools";
import { useSeo } from "../lib/seo";
import { useAuth } from "../context/AuthContext";
import { getDuel, finishDuel, Duel } from "../services/duelService";
import { getQuestionByRef, FipiTask } from "../services/fipiService";
import { announceNewAchievements } from "../services/achievementService";
import {
  Copy,
  Check,
  Loader2,
  AlertCircle,
  Trophy,
  Swords,
  ThumbsUp,
  ThumbsDown,
  TrendingUp,
  TrendingDown,
  Minus,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";

const POLL_MS = 3000;

function ShareCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/duel/join/${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Не удалось скопировать — скопируйте код вручную");
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="stat-num rounded-xl bg-secondary px-6 py-4 text-4xl tracking-[0.3em] text-primary sm:text-5xl">
        {code}
      </div>
      <Button variant="outline" onClick={copy}>
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? "Скопировано" : "Скопировать код"}
      </Button>
      <p className="max-w-sm break-all text-center text-xs text-muted-foreground">
        Отправьте другу код или прямую ссылку: {link}
      </p>
    </div>
  );
}

export function DuelRoom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user, isLoading: authLoading } = useAuth();

  useSeo({ title: "Дуэль по физике | FizQuiz", path: "/duel", noindex: true });

  const [duel, setDuel] = useState<Duel | null>(null);
  const [loadError, setLoadError] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [questions, setQuestions] = useState<FipiTask[] | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [numericInput, setNumericInput] = useState("");
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const resetAnswerState = () => {
    setNumericInput("");
    setSelectedOption(null);
    setAnswered(false);
    setIsCorrect(false);
  };

  const refreshDuel = async () => {
    if (!token || !id) return;
    try {
      const updated = await getDuel(token, id);
      setDuel(updated);
      setLoadError("");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Не удалось загрузить дуэль");
    }
  };

  useEffect(() => {
    if (!token || !id) return;
    refreshDuel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, id]);

  useEffect(() => {
    if (!duel) return;
    const needsPolling =
      (duel.status === "waiting" && duel.mode === "invite") ||
      (duel.status === "active" && duel.myFinished && !duel.opponentFinished);

    if (needsPolling) {
      pollRef.current = setInterval(refreshDuel, POLL_MS);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel?.status, duel?.myFinished, duel?.opponentFinished]);

  useEffect(() => {
    if (!duel || duel.status !== "active" || duel.myFinished || questions) return;
    let cancelled = false;
    Promise.all(duel.questions.map((ref) => getQuestionByRef(ref)))
      .then((tasks) => {
        if (cancelled) return;
        const valid = tasks.filter((t): t is FipiTask => !!t);
        setQuestions(valid);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Не удалось загрузить вопросы дуэли");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel?.status, duel?.myFinished]);

  const checkNumericAnswer = () => {
    if (!questions) return;
    const task = questions[qIndex];
    const parsed = parseFloat(numericInput.replace(",", "."));
    const correct =
      !Number.isNaN(parsed) &&
      task.correctNumeric !== undefined &&
      Math.abs(parsed - task.correctNumeric) <=
        Math.max(0.01, Math.abs(task.correctNumeric) * 0.01);
    setIsCorrect(correct);
    setAnswered(true);
  };

  const checkChoiceAnswer = (optionIndex: number) => {
    if (!questions || answered) return;
    const task = questions[qIndex];
    setSelectedOption(optionIndex);
    setIsCorrect(task.correctOptionIndex === optionIndex);
    setAnswered(true);
  };

  const goNext = async () => {
    const newScore = isCorrect ? score + 1 : score;
    setScore(newScore);
    resetAnswerState();

    if (!questions) return;
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      return;
    }

    if (!token || !id) return;
    setSubmitting(true);
    try {
      const { duel: updated, newAchievements } = await finishDuel(token, id, newScore);
      setDuel(updated);
      announceNewAchievements(newAchievements, (msg, opts) => toast.success(msg, opts));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось отправить результат");
    } finally {
      setSubmitting(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <Page>
        <PageBody>
          <AuthRequired what="Войдите или создайте аккаунт, чтобы участвовать в дуэлях." />
        </PageBody>
      </Page>
    );
  }

  if (authLoading || !duel) {
    return (
      <Page>
        <PageBody className="flex justify-center">
          {loadError ? (
            <Card className="max-w-md items-center gap-3 p-8 text-center">
              <AlertCircle className="text-warning" size={28} />
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button onClick={() => navigate("/duel")} className="mt-2">
                К дуэлям
              </Button>
            </Card>
          ) : (
            <Loader2 className="animate-spin text-primary" size={30} />
          )}
        </PageBody>
      </Page>
    );
  }

  return (
    <Page>
      <PageHero
        eyebrow="Дуэль · 1 × 1"
        title="Дуэль по физике"
        icon={Swords}
        size="sm"
        back={{ to: "/duel", label: "К дуэлям" }}
      />

      <PageBody size="sm">
        {duel.status === "waiting" && (
          <Card className="items-center gap-4 p-6 text-center sm:p-8">
            <p className="text-sm text-muted-foreground">
              Поделитесь кодом с другом — как только он войдёт, дуэль начнётся.
            </p>
            <ShareCode code={duel.code} />
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="animate-spin" size={16} />
              Ждём соперника…
            </div>
          </Card>
        )}

        {duel.status === "active" && !duel.myFinished && (
          <>
            {!questions && (
              <Card className="items-center gap-3 p-8 text-center text-sm text-muted-foreground">
                <Loader2 className="animate-spin text-primary" size={26} />
                Загружаем вопросы…
              </Card>
            )}

            {questions && questions.length > 0 && (
              <QuestionCard
                task={questions[qIndex]}
                index={qIndex}
                total={questions.length}
                score={score}
                numericInput={numericInput}
                onNumericInputChange={setNumericInput}
                selectedOption={selectedOption}
                answered={answered}
                isCorrect={isCorrect}
                onCheckNumeric={checkNumericAnswer}
                onCheckChoice={checkChoiceAnswer}
                onNext={goNext}
                submitting={submitting}
              />
            )}
          </>
        )}

        {duel.status === "active" && duel.myFinished && !duel.opponentFinished && (
          <Card className="items-center gap-2 p-6 text-center sm:p-8">
            <Trophy className="text-primary" size={30} />
            <p className="text-lg">
              Вы ответили верно на{" "}
              <span className="stat-num text-primary">{duel.myScore}</span> из {duel.questionCount}
            </p>
            <p className="text-sm text-muted-foreground">
              Ждём, пока {duel.opponentUsername || "соперник"} закончит свою попытку…
            </p>
            <Loader2 className="mt-2 animate-spin text-primary" size={20} />
          </Card>
        )}

        {duel.status === "finished" && (
          <ResultsCard duel={duel} onReplay={() => navigate("/duel")} />
        )}
      </PageBody>

      {duel.status === "active" && !duel.myFinished && <SolverTools />}
    </Page>
  );
}

function QuestionCard({
  task,
  index,
  total,
  score,
  numericInput,
  onNumericInputChange,
  selectedOption,
  answered,
  isCorrect,
  onCheckNumeric,
  onCheckChoice,
  onNext,
  submitting,
}: {
  task: FipiTask;
  index: number;
  total: number;
  score: number;
  numericInput: string;
  onNumericInputChange: (v: string) => void;
  selectedOption: number | null;
  answered: boolean;
  isCorrect: boolean;
  onCheckNumeric: () => void;
  onCheckChoice: (optionIndex: number) => void;
  onNext: () => void;
  submitting: boolean;
}) {
  const isLast = index + 1 >= total;
  const displayAnswer = task.answer.split("\n")[0].trim();

  return (
    <Card className="gap-0 p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Вопрос <span className="stat-num text-foreground">{index + 1}</span> из {total}
        </span>
        <span>
          Верно: <span className="stat-num text-success">{score}</span>
        </span>
      </div>
      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${(index / total) * 100}%` }}
        />
      </div>

      <p className="mb-3 whitespace-pre-line text-lg">{task.question}</p>

      {task.imageUrls && task.imageUrls.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {task.imageUrls.map((url, i) => (
            <img
              key={i}
              src={url}
              alt={`Иллюстрация ${i + 1}`}
              className="max-h-72 rounded-lg border border-border"
            />
          ))}
        </div>
      )}

      {task.duelMode === "choice" && task.options && (
        <div className="mt-4 flex flex-col gap-2">
          {task.options.map((option, i) => {
            const isSelected = selectedOption === i;
            const isTheCorrectOne = task.correctOptionIndex === i;
            let stateClasses = "border-border hover:border-primary/50";
            if (answered) {
              if (isTheCorrectOne) {
                stateClasses = "border-success bg-success/10 text-success";
              } else if (isSelected) {
                stateClasses = "border-destructive bg-destructive/10 text-destructive";
              } else {
                stateClasses = "border-border opacity-60";
              }
            }
            return (
              <button
                key={i}
                type="button"
                disabled={answered}
                onClick={() => onCheckChoice(i)}
                className={`rounded-lg border-2 px-4 py-3 text-left text-sm transition-colors ${stateClasses}`}
              >
                {option}
              </button>
            );
          })}
        </div>
      )}

      {task.duelMode === "numeric" && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            inputMode="decimal"
            placeholder="Ваш ответ (только число)"
            value={numericInput}
            onChange={(e) => onNumericInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !answered && numericInput.trim()) onCheckNumeric();
            }}
            disabled={answered}
            className="flex-1 rounded-lg border-2 border-border bg-transparent px-4 py-3 text-sm outline-none focus-visible:border-primary disabled:opacity-60"
          />
          {!answered && (
            <Button onClick={onCheckNumeric} disabled={!numericInput.trim()} className="shrink-0">
              Проверить
            </Button>
          )}
        </div>
      )}

      {answered && (
        <div className="mt-4 flex flex-col gap-3">
          <div
            className={`space-y-2 rounded-lg border-l-4 p-4 ${
              isCorrect ? "border-success bg-success/10" : "border-destructive bg-destructive/10"
            }`}
          >
            <p
              className={`flex items-center gap-2 ${
                isCorrect ? "text-success" : "text-destructive"
              }`}
            >
              {isCorrect ? <ThumbsUp size={16} /> : <ThumbsDown size={16} />}
              {isCorrect ? "Верно!" : `Неверно. Правильный ответ: ${displayAnswer}`}
            </p>
            {task.isAiGenerated && (
              <p className="flex items-start gap-1.5 text-xs text-warning">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                <span>Этот ответ сгенерирован ИИ — возможны ошибки.</span>
              </p>
            )}
          </div>
          <Button onClick={onNext} disabled={submitting}>
            {submitting && <Loader2 className="animate-spin" size={16} />}
            {isLast ? "Завершить дуэль" : "Следующий вопрос"}
          </Button>
        </div>
      )}
    </Card>
  );
}

function ResultsCard({ duel, onReplay }: { duel: Duel; onReplay: () => void }) {
  const myRole = duel.isPlayer1 ? "player1" : "player2";
  const iWon = duel.winner === myRole;
  const isDraw = duel.winner === "draw";

  return (
    <Card className="items-center gap-0 p-6 text-center sm:p-8">
      <Trophy
        className={`mb-3 ${!isDraw && iWon ? "text-amber-500" : "text-muted-foreground"}`}
        size={40}
      />
      <h2 className="mb-1 text-xl">
        {isDraw ? "Ничья" : iWon ? "Вы победили 🎉" : "Соперник оказался сильнее"}
      </h2>
      <p className="mb-6 text-sm text-muted-foreground">
        Итоги дуэли из {duel.questionCount} заданий
      </p>

      <div className="mb-6 grid w-full grid-cols-2 gap-4">
        <div
          className={`rounded-xl border-2 p-4 ${
            !isDraw && iWon ? "border-success bg-success/10" : "border-border"
          }`}
        >
          <p className="mb-1 text-sm text-muted-foreground">Вы</p>
          <p className="stat-num text-3xl">{duel.myScore}</p>
        </div>
        <div
          className={`rounded-xl border-2 p-4 ${
            !isDraw && !iWon ? "border-success bg-success/10" : "border-border"
          }`}
        >
          <p className="mb-1 truncate text-sm text-muted-foreground">
            {duel.opponentUsername || "Соперник"}
          </p>
          <p className="stat-num text-3xl">{duel.opponentScore}</p>
        </div>
      </div>

      {duel.myRatingChange != null && (
        <div className="mb-6 flex items-center justify-center gap-2 text-sm">
          <span className="text-muted-foreground">Рейтинг:</span>
          <span className="tabular-nums">{duel.myRatingBefore}</span>
          <span
            className={`flex items-center gap-1 tabular-nums ${
              duel.myRatingChange > 0
                ? "text-success"
                : duel.myRatingChange < 0
                ? "text-destructive"
                : "text-muted-foreground"
            }`}
          >
            {duel.myRatingChange > 0 ? (
              <TrendingUp size={14} />
            ) : duel.myRatingChange < 0 ? (
              <TrendingDown size={14} />
            ) : (
              <Minus size={14} />
            )}
            {duel.myRatingChange > 0 ? "+" : ""}
            {duel.myRatingChange}
          </span>
          <span className="text-muted-foreground">→</span>
          <span className="stat-num">{duel.myRatingAfter}</span>
        </div>
      )}

      {duel.myRatingChange == null && duel.mode === "invite" && (
        <p className="mb-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <KeyRound size={13} />
          Дуэль по коду приглашения — рейтинг за неё не начисляется
        </p>
      )}

      <Button onClick={onReplay}>Играть ещё раз</Button>
    </Card>
  );
}
