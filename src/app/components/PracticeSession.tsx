import { useState } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { useAuth } from "../context/AuthContext";
import { FipiTask } from "../services/fipiService";
import { submitSession } from "../services/sessionService";
import { announceNewAchievements } from "../services/achievementService";
import { Loader2, AlertCircle, ThumbsUp, ThumbsDown, Flame, X, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export function PracticeSession({
  subjectId,
  subjectName,
  topicKey,
  topicTitle,
  questions,
  onExit,
  onRestart,
}: {
  subjectId: number;
  subjectName: string;
  topicKey: string;
  topicTitle: string;
  questions: FipiTask[];
  onExit: () => void;
  onRestart: () => void;
}) {
  const { token } = useAuth();

  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [finished, setFinished] = useState(false);
  const [streak, setStreak] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState("");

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

  const task = questions[qIndex];

  const checkNumericAnswer = () => {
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
    if (answered) return;
    setSelectedOption(optionIndex);
    setIsCorrect(task.correctOptionIndex === optionIndex);
    setAnswered(true);
  };

  const goNext = async () => {
    const newScore = isCorrect ? score + 1 : score;
    setScore(newScore);
    resetAnswerState();

    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      return;
    }

    setFinished(true);
    if (!token) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await submitSession(token, {
        subjectId,
        subjectName,
        topicKey,
        topicTitle,
        questionCount: questions.length,
        correctCount: newScore,
      });
      setStreak(result.streak);
      announceNewAchievements(result.newAchievements, (msg, opts) => toast.success(msg, opts));
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Не удалось сохранить результат занятия"
      );
      toast.error("Результат занятия не сохранился, но само занятие пройдено");
    } finally {
      setSubmitting(false);
    }
  };

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <Card className="items-center gap-0 p-6 text-center sm:p-8">
        <p className="eyebrow mb-3">Занятие пройдено</p>
        <p className="stat-num text-5xl text-primary">
          {score}
          <span className="text-2xl text-muted-foreground">/{questions.length}</span>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {pct}% верных по теме «{topicTitle}»
        </p>

        {submitting && (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="animate-spin" size={14} />
            Сохраняем результат…
          </p>
        )}

        {!submitting && streak !== null && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-streak/15 px-4 py-1.5 text-sm text-streak">
            <Flame size={16} />
            Занятий подряд: {streak}
          </div>
        )}

        {!submitting && submitError && (
          <p className="mt-4 flex items-center gap-1.5 text-sm text-warning">
            <AlertCircle size={14} />
            {submitError}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button variant="outline" onClick={onExit}>
            К списку заданий
          </Button>
          <Button onClick={onRestart}>
            <RotateCcw size={16} />
            Ещё занятие
          </Button>
        </div>
      </Card>
    );
  }

  const isLast = qIndex + 1 >= questions.length;
  const displayAnswer = task.answer.split("\n")[0].trim();

  return (
    <Card className="gap-0 p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Задание <span className="stat-num text-foreground">{qIndex + 1}</span> из{" "}
          {questions.length}
        </span>
        <div className="flex items-center gap-3">
          <span>
            Верно: <span className="stat-num text-success">{score}</span>
          </span>
          <button
            type="button"
            onClick={onExit}
            aria-label="Выйти из занятия"
            className="text-muted-foreground transition-colors hover:text-destructive"
          >
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${(qIndex / questions.length) * 100}%` }}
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
                onClick={() => checkChoiceAnswer(i)}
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
            onChange={(e) => setNumericInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !answered && numericInput.trim()) checkNumericAnswer();
            }}
            disabled={answered}
            className="flex-1 rounded-lg border-2 border-border bg-transparent px-4 py-3 text-sm outline-none focus-visible:border-primary disabled:opacity-60"
          />
          {!answered && (
            <Button onClick={checkNumericAnswer} disabled={!numericInput.trim()} className="shrink-0">
              Проверить
            </Button>
          )}
        </div>
      )}

      {answered && (
        <div className="mt-4 flex flex-col gap-3">
          <div
            className={`space-y-2 rounded-lg border-l-4 p-4 ${
              isCorrect
                ? "border-success bg-success/10"
                : "border-destructive bg-destructive/10"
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
          <Button onClick={goNext}>
            {isLast ? "Завершить занятие" : "Следующий вопрос"}
          </Button>
        </div>
      )}
    </Card>
  );
}
