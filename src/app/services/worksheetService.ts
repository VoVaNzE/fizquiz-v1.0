// Сборка Word-файла (.doc) с заданиями темы для печати/раздачи.
//
// Делаем не .docx, а Word-совместимый HTML с MSO-разметкой страницы —
// без зависимостей, открывается в MS Word, LibreOffice и Google Docs.
// Картинки заданий берём через прокси на бэкенде (у oge.fipi.ru нет CORS)
// и вшиваем как data-URI, чтобы файл был самодостаточным.

import { FipiTask } from "./fipiService";

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:4000";

export interface WorksheetOptions {
  subjectName: string;
  topicTitle: string;
  tasks: FipiTask[];
  /** Выбранные типы заданий; null — брать все. */
  types: string[] | null;
  includeAnswers: boolean;
  includeImages: boolean;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const textBlock = (s: string) => escapeHtml(s).replace(/\n/g, "<br>");

/**
 * Приводим ответ к читаемому виду:
 * - «3 2» + поля [«Частота», «Длина»]  → «Частота — 3; Длина — 2»
 * - «3» + варианты                      → текст третьего варианта
 * - «10» + unit «м/с»                   → «10 м/с»
 * - иначе — как есть (может содержать «Решение: …»)
 */
function formatAnswer(task: FipiTask): string {
  const answer = task.answer.trim();

  if (task.answerFields && task.answerFields.length > 0) {
    const tokens = answer.split(/\s+/);
    if (tokens.length === task.answerFields.length) {
      return task.answerFields.map((f, i) => `${f} — ${tokens[i]}`).join("; ");
    }
  }

  if (task.options && task.options.length > 0 && /^\d+$/.test(answer)) {
    const idx = parseInt(answer, 10);
    if (idx >= 1 && idx <= task.options.length) {
      return task.options[idx - 1];
    }
  }

  const firstLine = answer.split("\n")[0].trim();
  const bareNumber = /^-?\d+(?:[.,]\d+)?$/.test(firstLine);
  return bareNumber && task.unit ? `${firstLine} ${task.unit}` : answer;
}

async function fetchImageOnce(url: string): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/api/v1/fipi-image?url=${encodeURIComponent(url)}`);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  const first = await fetchImageOnce(url);
  if (first) return first;
  await new Promise((r) => setTimeout(r, 400));
  return fetchImageOnce(url);
}

/** Качает картинки пачками, чтобы не открывать 50 запросов разом. */
async function resolveImages(urls: string[]): Promise<Map<string, string>> {
  const unique = Array.from(new Set(urls));
  const map = new Map<string, string>();
  const BATCH = 6;
  for (let i = 0; i < unique.length; i += BATCH) {
    const slice = unique.slice(i, i + BATCH);
    const results = await Promise.all(slice.map(fetchImageAsDataUri));
    slice.forEach((url, j) => {
      const data = results[j];
      if (data) map.set(url, data);
    });
  }
  return map;
}

function buildHtml(opts: WorksheetOptions, images: Map<string, string>, tasks: FipiTask[]): string {
  const today = new Date().toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const typeNote =
    opts.types && opts.types.length > 0
      ? ` · типы: ${opts.types.join(", ")}`
      : "";

  const questionsHtml = tasks
    .map((task, i) => {
      const n = i + 1;
      const parts: string[] = [];
      parts.push(
        `<p class="q-head"><span class="q-num">${n}.</span> ${textBlock(task.question)} ` +
          `<span class="meta">(№&nbsp;${escapeHtml(task.fipiId)})</span></p>`
      );

      if (opts.includeImages && task.imageUrls) {
        for (const url of task.imageUrls) {
          const src = images.get(url) || url;
          parts.push(`<p class="q-img"><img src="${src}" alt=""></p>`);
        }
      }

      if (task.options && task.options.length > 0) {
        parts.push(
          `<div class="q-opts">${task.options
            .map((o) => `<div>${escapeHtml(o)}</div>`)
            .join("")}</div>`
        );
      }

      if (task.answerFields && task.answerFields.length > 0) {
        parts.push(
          `<p class="q-fields">Запишите в ответ: ${task.answerFields
            .map(escapeHtml)
            .join(" · ")}</p>`
        );
      }

      return `<div class="q">${parts.join("\n")}</div>`;
    })
    .join("\n");

  const answersHtml = opts.includeAnswers
    ? `<div class="answers"><h2>Ответы</h2>` +
      tasks
        .map((task, i) => {
          const ai = task.isAiGenerated
            ? ` <span class="meta">(ответ сгенерирован ИИ — перепроверьте)</span>`
            : "";
          const a = task.answer.trim()
            ? textBlock(formatAnswer(task))
            : `<span class="meta">ФИПИ не публикует ответ в открытом банке</span>`;
          return `<p>${i + 1}. ${a}${ai}</p>`;
        })
        .join("\n") +
      `</div>`
    : "";

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escapeHtml(opts.subjectName)} — ${escapeHtml(opts.topicTitle)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
<style>
@page { size: A4; margin: 2cm; }
body { font-family: "Times New Roman", serif; font-size: 12pt; line-height: 1.4; color: #000; background: #fff; }
h1 { font-size: 17pt; margin: 0 0 4pt; }
h2 { font-size: 14pt; margin: 0 0 8pt; }
.meta { color: #666; font-size: 10pt; }
.subtitle { margin: 0 0 16pt; }
hr { border: none; border-top: 1px solid #999; margin: 12pt 0 16pt; }
.q { margin: 0 0 14pt; }
.q-head { margin: 0 0 4pt; }
.q-num { font-weight: bold; }
.q-img { margin: 4pt 0; }
.q-img img { max-width: 15cm; height: auto; }
.q-opts { margin: 2pt 0 2pt 1.2em; }
.q-fields { margin: 2pt 0; font-style: italic; }
.answers { page-break-before: always; }
.answers p { margin: 0 0 4pt; }
</style>
</head>
<body>
<h1>${escapeHtml(opts.subjectName)}. ${escapeHtml(opts.topicTitle)}</h1>
<p class="subtitle meta">Задания ОГЭ (открытый банк ФИПИ) · ${tasks.length}&nbsp;шт.${typeNote} · ${today}</p>
<hr>
${questionsHtml}
${answersHtml}
</body>
</html>`;
}

export async function downloadWorksheet(opts: WorksheetOptions): Promise<void> {
  const tasks = opts.types
    ? opts.tasks.filter((t) => t.answerType && opts.types!.includes(t.answerType))
    : opts.tasks;

  if (tasks.length === 0) {
    throw new Error("Нет заданий выбранного типа");
  }

  const imageUrls = opts.includeImages
    ? tasks.flatMap((t) => t.imageUrls || [])
    : [];
  const images = imageUrls.length > 0 ? await resolveImages(imageUrls) : new Map<string, string>();

  const html = buildHtml(opts, images, tasks);
  const blob = new Blob(["﻿", html], { type: "application/msword" });

  const safeTopic = opts.topicTitle.replace(/[^\p{L}\p{N}\s-]/gu, "").trim() || "задания";
  const suffix = opts.includeAnswers ? " (с ответами)" : "";
  const filename = `${safeTopic} — задания${suffix}.doc`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
