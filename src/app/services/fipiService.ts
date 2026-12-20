// Вопросы ОГЭ по физике берутся из заранее подготовленных статичных файлов
// src/app/data/questions/<questionsKey>.json — по одному файлу на тему (см.
// questionsKey в src/app/data/subjects.ts). Каждый файл — это реальный банк
// заданий ФИПИ с уже подставленными ответами.
//
// Важно про ответы: сам ФИПИ в открытом банке заданий не публикует правильный
// ответ на все задания — проверка части заданий (тип "дайте развёрнутый ответ")
// идёт только вручную. Там, где ответ добавлен вручную/сгенерирован ИИ, а не
// пришёл с сайта ФИПИ, у вопроса стоит "ai_generated": true — в интерфейсе
// рядом с таким ответом показывается предупреждение, что его нужно
// перепроверять (см. isAiGenerated ниже и TopicDetail.tsx).

export type DuelAnswerMode = "numeric" | "choice";

export interface FipiTask {
  id: number;
  fipiId: string;
  question: string;
  unit?: string;
  options?: string[];
  answerFields?: string[];
  answer: string;
  isAiGenerated: boolean;
  imageUrls?: string[];
  answerType?: string;
  // Заполняются только для заданий, отобранных под дуэль (см. classifyForDuel
  // ниже) — определяют, как проверять ответ игрока автоматически.
  duelMode?: DuelAnswerMode;
  correctNumeric?: number;
  correctOptionIndex?: number;
}

interface RawQuestion {
  id: string;
  type: string;
  question: string;
  unit?: string;
  options?: string[];
  answer_fields?: string[];
  answer: string;
  image_url?: string;
  ai_generated?: boolean;
}

interface RawFile {
  questions: RawQuestion[];
}

// Vite подхватит все файлы по этому шаблону и создаст для каждого отдельный чанк —
// конкретная тема подгружается только тогда, когда пользователь её открывает.
const questionModules = import.meta.glob<RawFile>("../data/questions/*.json", {
  import: "default",
});

function mapQuestions(raw: RawQuestion[]): FipiTask[] {
  return raw.map((q, index) => ({
    id: index + 1,
    fipiId: q.id,
    question: q.question?.trim() || `Задание ${index + 1}`,
    unit: q.unit || undefined,
    options: q.options && q.options.length > 0 ? q.options : undefined,
    answerFields: q.answer_fields && q.answer_fields.length > 0 ? q.answer_fields : undefined,
    answer: q.answer?.trim() || "",
    isAiGenerated: !!q.ai_generated,
    imageUrls: q.image_url ? [q.image_url] : undefined,
    answerType: q.type,
  }));
}

const cache = new Map<string, RawFile>();

async function loadQuestionsFile(questionsKey: string): Promise<RawFile> {
  if (cache.has(questionsKey)) return cache.get(questionsKey)!;

  const path = `../data/questions/${questionsKey}.json`;
  const loader = questionModules[path];
  if (!loader) {
    throw new Error(`Не найден файл заданий для темы "${questionsKey}"`);
  }
  const data = await loader();
  cache.set(questionsKey, data);
  return data;
}

// Возвращает задания для конкретной темы (по её questionsKey из subjects.ts).
export async function getPhysicsOgeQuestions(questionsKey: string): Promise<FipiTask[]> {
  const raw = await loadQuestionsFile(questionsKey);
  return mapQuestions(raw.questions);
}

// --- Дуэли 1×1 ---
// Сервер знает только пары {topicKey, fipiId} — сам текст вопросов не
// хранится и не проходит через бэкенд, оба игрока подгружают его из тех же
// статичных файлов на клиенте. Это гарантирует, что оба видят один и тот
// же вопрос, не дублируя банк заданий на сервере.

export interface DuelQuestionRef {
  topicKey: string;
  fipiId: string;
}

// Типы заданий, которые не подходят для автоматической проверки в дуэли:
// развёрнутый ответ проверяется только вручную, а "установите соответствие" /
// "несколько правильных ответов" — это не просто число и не выбор одного варианта.
const EXCLUDED_DUEL_TYPES = new Set([
  "дайте развернутый ответ",
  "дайте развернутый ответ (практическая работа)",
  "установите соответствие",
  "установите соответствие и впишите ответ",
  "выберите один или несколько правильных ответов",
]);

// Достаёт число из ответа вида "6 см", "0,25" или "100 Н\nРешение: ...":
// берёт только первую строку и первое число в ней, запятая = разделитель.
function parseNumericAnswer(raw: string): number | null {
  const firstLine = raw.split("\n")[0].trim();
  const match = firstLine.match(/-?\d+(?:[.,]\d+)?/);
  if (!match) return null;
  const value = parseFloat(match[0].replace(",", "."));
  return Number.isNaN(value) ? null : value;
}

type DuelClassification =
  | { mode: "numeric"; correctNumeric: number }
  | { mode: "choice"; correctOptionIndex: number }
  | null;

// Решает, годится ли задание для дуэли, и если да — как его проверять.
// В дуэль попадают только два типа: впиши число (без единиц измерения и
// решения в ответе игрока) или выбери один вариант из списка.
function classifyForDuel(q: RawQuestion): DuelClassification {
  if (EXCLUDED_DUEL_TYPES.has(q.type)) return null;
  const answer = (q.answer || "").trim();
  if (!answer) return null;

  if (q.type === "выберите правильный ответ" && q.options && q.options.length > 0) {
    const idx = parseInt(answer.split("\n")[0].trim(), 10);
    if (!Number.isNaN(idx) && idx >= 1 && idx <= q.options.length) {
      return { mode: "choice", correctOptionIndex: idx - 1 };
    }
    return null;
  }

  if (!q.options && !q.answer_fields) {
    const num = parseNumericAnswer(answer);
    if (num !== null) {
      return { mode: "numeric", correctNumeric: num };
    }
  }

  return null;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// --- Занятия (тренировочные варианты по одной теме) ---
// Тот же принцип автопроверки, что и в дуэлях (число или выбор варианта),
// но без соперника — соло-тренажёр в рамках одной темы.

const PRACTICE_SESSION_SIZE = 10;

export async function getPracticeQuestions(questionsKey: string): Promise<FipiTask[]> {
  const raw = await loadQuestionsFile(questionsKey);

  const eligible = raw.questions
    .map((q) => {
      const classification = classifyForDuel(q);
      if (!classification) return null;
      const task = mapQuestions([q])[0];
      if (classification.mode === "numeric") {
        task.duelMode = "numeric";
        task.correctNumeric = classification.correctNumeric;
      } else {
        task.duelMode = "choice";
        task.correctOptionIndex = classification.correctOptionIndex;
      }
      return task;
    })
    .filter((t): t is FipiTask => !!t);

  return shuffle(eligible).slice(0, Math.min(PRACTICE_SESSION_SIZE, eligible.length));
}

// Случайно выбирает `count` заданий с ответом (без ответа — нечего сверять
// в дуэли) вперемешку из всех переданных тем.
export async function pickRandomDuelQuestions(
  topicKeys: string[],
  count: number
): Promise<DuelQuestionRef[]> {
  const files = await Promise.all(topicKeys.map((key) => loadQuestionsFile(key)));

  const pool: DuelQuestionRef[] = [];
  files.forEach((file, i) => {
    file.questions
      .filter((q) => classifyForDuel(q) !== null)
      .forEach((q) => pool.push({ topicKey: topicKeys[i], fipiId: q.id }));
  });

  if (pool.length === 0) {
    throw new Error("В выбранных темах нет заданий с числовым ответом или выбором варианта, подходящих для дуэли");
  }

  return shuffle(pool).slice(0, Math.min(count, pool.length));
}

// Подгружает полный текст задания по ссылке {topicKey, fipiId} — используется
// в дуэли, когда набор вопросов уже зафиксирован сервером.
export async function getQuestionByRef(ref: DuelQuestionRef): Promise<FipiTask | null> {
  const file = await loadQuestionsFile(ref.topicKey);
  const index = file.questions.findIndex((q) => q.id === ref.fipiId);
  if (index === -1) return null;
  const raw = file.questions[index];
  const task = mapQuestions([raw])[0];

  const classification = classifyForDuel(raw);
  if (classification?.mode === "numeric") {
    task.duelMode = "numeric";
    task.correctNumeric = classification.correctNumeric;
  } else if (classification?.mode === "choice") {
    task.duelMode = "choice";
    task.correctOptionIndex = classification.correctOptionIndex;
  }

  return task;
}
