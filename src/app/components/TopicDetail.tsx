import { useParams, useNavigate, Link } from "react-router";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { subjects, Task } from "../data/subjects";
import {
  BookOpen,
  CheckCircle,
  ExternalLink,
  Download,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Flag,
  GraduationCap,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { Document, Page as PdfPage, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Page, PageHero, PageBody } from "./Page";
import { ReportDialog } from "./ReportDialog";
import { PracticeSession } from "./PracticeSession";
import { WorksheetDownload } from "./WorksheetDownload";
import { SolverTools } from "./tools/SolverTools";
import { useSeo, breadcrumbLd } from "../lib/seo";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./ui/breadcrumb";
import { useAuth } from "../context/AuthContext";
import { getPhysicsOgeQuestions, getPracticeQuestions, FipiTask } from "../services/fipiService";

// Воркер pdf.js — с CDN, версия совпадает с той, что использует react-pdf.
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

function PdfViewer({ url, title }: { url: string; title: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setContainerWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPageNumber(1);
    setLoadError("");
  }, []);

  const onDocumentLoadError = useCallback(() => {
    setLoadError("Не удалось отобразить PDF прямо на странице.");
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">PDF с теорией</span>
        <div className="flex items-center gap-4">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            Открыть в новой вкладке
            <ExternalLink size={14} />
          </a>
          <a href={url} download className="flex items-center gap-1 text-sm text-primary hover:underline">
            Скачать
            <Download size={14} />
          </a>
        </div>
      </div>

      <div
        ref={containerRef}
        role="group"
        aria-label={`PDF: ${title}`}
        className="flex w-full justify-center overflow-auto rounded-lg border border-border bg-muted"
        style={{ minHeight: 300 }}
      >
        <Document
          file={url}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={onDocumentLoadError}
          loading={
            <div className="flex items-center gap-2 py-16 text-primary">
              <Loader2 className="animate-spin" size={20} />
              <span>Загрузка PDF…</span>
            </div>
          }
          error={
            <div className="flex flex-col items-center gap-2 px-4 py-16 text-center text-warning">
              <AlertCircle size={20} />
              <span>{loadError || "Не удалось загрузить PDF"}</span>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Открыть файл в новой вкладке
              </a>
            </div>
          }
        >
          {containerWidth > 0 && numPages && (
            <PdfPage
              key={pageNumber}
              pageNumber={pageNumber}
              width={Math.min(containerWidth - 16, 720)}
              renderTextLayer
              renderAnnotationLayer
            />
          )}
        </Document>
      </div>

      {numPages && numPages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="sm"
            disabled={pageNumber <= 1}
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={16} />
            Назад
          </Button>
          <span className="whitespace-nowrap text-sm text-muted-foreground">
            Страница <span className="stat-num text-foreground">{pageNumber}</span> из {numPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={pageNumber >= numPages}
            onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
          >
            Вперёд
            <ChevronRight size={16} />
          </Button>
        </div>
      )}
    </div>
  );
}

function QuestionCard({
  task,
  index,
  showAnswer,
  onToggle,
  subjectName,
  topicTitle,
}: {
  task: FipiTask | Task;
  index: number;
  showAnswer: boolean;
  onToggle: () => void;
  subjectName: string;
  topicTitle: string;
}) {
  const [reportOpen, setReportOpen] = useState(false);
  const hasImages = "imageUrls" in task && task.imageUrls && task.imageUrls.length > 0;
  const hasOptions = "options" in task && task.options && task.options.length > 0;
  const hasAnswerFields = "answerFields" in task && task.answerFields && task.answerFields.length > 0;
  const unit = "unit" in task ? task.unit : undefined;
  const fipiId = "fipiId" in task ? task.fipiId : undefined;

  return (
    <Card className="gap-0 p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground">
          Задание <span className="stat-num">{index + 1}</span>
        </span>
        {"fipiId" in task && task.fipiId && (
          <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            № {task.fipiId}
          </span>
        )}
        {"answerType" in task && task.answerType && (
          <span className="rounded bg-achievement/15 px-2 py-0.5 text-xs capitalize text-achievement">
            {task.answerType}
          </span>
        )}
        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="ml-auto flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-destructive"
        >
          <Flag size={13} />
          Сообщить об ошибке
        </button>
      </div>

      <p className="whitespace-pre-line text-lg">{task.question}</p>

      {hasImages && (
        <div className="mt-3 flex flex-wrap gap-2">
          {(task as FipiTask).imageUrls!.map((url, i) => (
            <img
              key={i}
              src={url}
              alt={`Иллюстрация ${i + 1}`}
              className="max-h-96 rounded-lg border border-border"
            />
          ))}
        </div>
      )}

      {hasAnswerFields && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(task as FipiTask).answerFields!.map((f, i) => (
            <span key={i} className="rounded bg-muted px-2 py-1 text-sm text-muted-foreground">
              {f}
            </span>
          ))}
        </div>
      )}

      {hasOptions && (
        <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
          {(task as FipiTask).options!.map((o, i) => (
            <li key={i}>{o}</li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        {task.answer.trim() ? (
          <>
            <Button variant={showAnswer ? "default" : "outline"} size="sm" onClick={onToggle}>
              {showAnswer ? "Скрыть ответ" : "Показать ответ"}
            </Button>
            {showAnswer && (
              <div className="mt-4 space-y-2 rounded-lg border-l-4 border-success bg-success/10 p-4">
                <p className="whitespace-pre-line text-success">
                  <strong>Ответ:</strong> {task.answer}
                  {unit ? ` ${unit}` : ""}
                </p>
                {"isAiGenerated" in task && task.isAiGenerated && (
                  <p className="flex items-start gap-1.5 text-xs text-warning">
                    <AlertCircle size={14} className="mt-0.5 shrink-0" />
                    <span>
                      Ответ сгенерирован ИИ (ФИПИ не публикует официальные ответы в открытом
                      банке) — перепроверьте по теории или с учителем.
                    </span>
                  </p>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="flex items-start gap-2 rounded-lg border-l-4 border-border bg-muted p-3 text-sm text-muted-foreground">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>
              ФИПИ не публикует готовый ответ на это задание в открытом банке — проверьте
              себя по теории выше.
            </span>
          </div>
        )}
      </div>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        context={{ questionId: fipiId, questionText: task.question, subjectName, topicTitle }}
      />
    </Card>
  );
}

export function TopicDetail() {
  const { subjectId, topicId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showAnswers, setShowAnswers] = useState<{ [key: number]: boolean }>({});
  const [tasks, setTasks] = useState<(FipiTask | Task)[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState<string | null>(null);

  const [practiceQuestions, setPracticeQuestions] = useState<FipiTask[] | null>(null);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceKey, setPracticeKey] = useState(0);

  const subject = subjects.find((s) => s.id === Number(subjectId));
  const topic = subject?.topics.find((t) => t.id === Number(topicId));
  const isPhysics = subject?.id === 3;

  useSeo({
    title:
      subject && topic
        ? `${topic.title} — теория и задания ОГЭ по физике (ФИПИ) | FizQuiz`
        : "Тема ОГЭ | FizQuiz",
    description:
      subject && topic
        ? `${topic.title} для ОГЭ по физике: краткая теория, задания из открытого банка ФИПИ с ответами, тренажёр с автопроверкой и выгрузка заданий в Word.`
        : undefined,
    path: `/subjects/${subjectId}/topics/${topicId}`,
    jsonLd:
      subject && topic
        ? [
            breadcrumbLd([
              { name: "Главная", path: "/" },
              { name: subject.name, path: `/subjects/${subject.id}` },
              { name: topic.title, path: `/subjects/${subject.id}/topics/${topic.id}` },
            ]),
            {
              "@context": "https://schema.org",
              "@type": "Course",
              name: `${topic.title} — подготовка к ОГЭ по физике`,
              description: `Теория и задания из открытого банка ФИПИ по теме «${topic.title}» с ответами и тренажёром.`,
              inLanguage: "ru",
              educationalLevel: "ОГЭ, 9 класс",
              about: topic.title,
              provider: {
                "@type": "Organization",
                name: "FizQuiz",
                url: "https://fizquiz.ru/",
              },
              hasCourseInstance: {
                "@type": "CourseInstance",
                courseMode: "online",
                courseWorkload: "PT2H",
              },
            },
          ]
        : undefined,
  });

  useEffect(() => {
    if (!topic) return;

    if (!isPhysics) {
      setTasks(topic.tasks);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    getPhysicsOgeQuestions(topic.questionsKey)
      .then((result) => {
        if (!cancelled) setTasks(result);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setTasks(topic.tasks);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [subjectId, topicId]);

  useEffect(() => {
    setTypeFilter(null);
    setPracticeQuestions(null);
  }, [subjectId, topicId]);

  const startPractice = async () => {
    if (!topic || !isPhysics) return;
    setPracticeLoading(true);
    try {
      const questions = await getPracticeQuestions(topic.questionsKey);
      if (questions.length === 0) {
        setError("В этой теме пока нет заданий, подходящих для занятия");
        return;
      }
      setPracticeQuestions(questions);
      setPracticeKey((k) => k + 1);
    } catch {
      setError("Не удалось подготовить занятие по этой теме");
    } finally {
      setPracticeLoading(false);
    }
  };

  const exitPractice = () => setPracticeQuestions(null);

  const availableTypes = Array.from(
    new Set(
      tasks
        .map((t) => ("answerType" in t ? t.answerType : undefined))
        .filter((t): t is string => !!t)
    )
  );

  const visibleTasks = typeFilter
    ? tasks.filter((t) => "answerType" in t && t.answerType === typeFilter)
    : tasks;

  const toggleAnswer = (taskId: number) =>
    setShowAnswers((prev) => ({ ...prev, [taskId]: !prev[taskId] }));

  if (!subject || !topic) {
    return (
      <Page>
        <PageBody className="text-center">
          <h1 className="mb-3">Тема не найдена</h1>
          <Button onClick={() => navigate("/subjects/3")}>К темам физики</Button>
        </PageBody>
      </Page>
    );
  }

  return (
    <Page>
      <PageHero
        eyebrow={
          <span className="flex items-center gap-1.5">
            {subject.name} <ChevronRight size={12} /> {topic.title}
          </span>
        }
        title={topic.title}
        size="lg"
        back={{ to: `/subjects/${subject.id}`, label: "Назад к темам" }}
      />

      <PageBody size="lg">
        <Breadcrumb className="mb-5">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/">Главная</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={`/subjects/${subject.id}`}>{subject.name}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{topic.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Card className="gap-0 p-5 sm:p-8">
          <div className="mb-4 flex items-center gap-2">
            <BookOpen className="text-primary" size={22} />
            <h2 className="text-xl">Теория</h2>
          </div>
          <PdfViewer url={topic.pdfUrl} title={topic.title} />
        </Card>

        {isPhysics && (
          <div className="mt-6">
            {!practiceQuestions ? (
              <Card className="flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <GraduationCap size={22} />
                  </span>
                  <div>
                    <h3 className="text-base">Занятие по теме «{topic.title}»</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Тренировочный вариант с автопроверкой — впишите число или выберите
                      ответ, как в дуэли.
                    </p>
                  </div>
                </div>
                {!user ? (
                  <div className="flex shrink-0 gap-2">
                    <Button asChild variant="outline">
                      <Link to="/login">Войти</Link>
                    </Button>
                    <Button asChild>
                      <Link to="/register">Регистрация</Link>
                    </Button>
                  </div>
                ) : (
                  <Button onClick={startPractice} disabled={practiceLoading} className="shrink-0">
                    {practiceLoading && <Loader2 className="animate-spin" size={16} />}
                    Начать занятие
                  </Button>
                )}
              </Card>
            ) : (
              <PracticeSession
                key={practiceKey}
                subjectId={subject.id}
                subjectName={subject.name}
                topicKey={topic.questionsKey}
                topicTitle={topic.title}
                questions={practiceQuestions}
                onExit={exitPractice}
                onRestart={startPractice}
              />
            )}
          </div>
        )}

        {isPhysics && !loading && tasks.length > 0 && (
          <div className="mt-6">
            <WorksheetDownload
              tasks={tasks as FipiTask[]}
              subjectName={subject.name}
              topicTitle={topic.title}
              availableTypes={availableTypes}
            />
          </div>
        )}

        <div className="mt-8">
          <div className="mb-4 flex items-center gap-2">
            <CheckCircle className="text-success" size={22} />
            <h2 className="text-xl">Практические задания</h2>
            {isPhysics && !loading && tasks.length > 0 && (
              <span className="text-sm font-normal text-muted-foreground">
                — {visibleTasks.length} из {tasks.length} с ФИПИ
              </span>
            )}
          </div>

          {isPhysics && !loading && availableTypes.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTypeFilter(null)}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  typeFilter === null
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:border-primary/50"
                }`}
              >
                Все типы ({tasks.length})
              </button>
              {availableTypes.map((type) => {
                const count = tasks.filter(
                  (t) => "answerType" in t && t.answerType === type
                ).length;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTypeFilter(type)}
                    className={`rounded-full border px-3 py-1.5 text-xs capitalize transition-colors ${
                      typeFilter === type
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {type} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {loading && (
            <Card className="mb-4 flex-row items-center gap-3 p-5 text-primary">
              <Loader2 size={20} className="animate-spin" />
              <p>Загрузка заданий с ФИПИ…</p>
            </Card>
          )}

          {error && (
            <Card className="mb-4 flex-row items-start gap-3 border-warning/40 bg-warning/5 p-4">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-warning" />
              <p className="text-sm text-warning">{error} — показаны демо-задания.</p>
            </Card>
          )}

          <div className="space-y-4">
            {visibleTasks.map((task, index) => (
              <QuestionCard
                key={task.id}
                task={task}
                index={index}
                showAnswer={!!showAnswers[task.id]}
                onToggle={() => toggleAnswer(task.id)}
                subjectName={subject.name}
                topicTitle={topic.title}
              />
            ))}
          </div>

          {!loading && !error && tasks.length === 0 && (
            <Card className="flex-row items-start gap-3 p-6">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">По этой теме пока нет заданий.</p>
            </Card>
          )}

          {!loading && tasks.length > 0 && visibleTasks.length === 0 && (
            <Card className="flex-row items-start gap-3 p-6">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Нет заданий выбранного типа — попробуйте другой фильтр.
              </p>
            </Card>
          )}
        </div>

        <nav className="mt-10 border-t border-border pt-6" aria-label="Другие темы ОГЭ по физике">
          <p className="eyebrow mb-3">Другие темы</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {subject.topics
              .filter((t) => t.id !== topic.id)
              .map((t) => (
                <Link
                  key={t.id}
                  to={`/subjects/${subject.id}/topics/${t.id}`}
                  className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-2.5 text-sm transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {t.title} — задания ОГЭ
                  <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
                </Link>
              ))}
          </div>
        </nav>
      </PageBody>

      {isPhysics && <SolverTools />}
    </Page>
  );
}
