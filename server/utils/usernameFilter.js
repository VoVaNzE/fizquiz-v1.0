// Фильтр недопустимых имён пользователей.
//
// Люди обходят простое сравнение со списком слов, подменяя буквы похожими
// цифрами/символами или латиницей ("и" -> "1"/"i", "ч" -> "4", "п" -> "TT",
// "бля" -> "бl9" и т.п.) или разбивая слово разделителями ("с_у_к_а").
// Поэтому перед сравнением с чёрным списком строка нормализуется:
//   1) убираются "_", "-" и пробелы, которыми разбивают слово;
//   2) двух-трёхбуквенные латинские связки сводятся к похожей букве
//      кириллицы (ch -> ч, tt -> п, sh -> ш и т.д.);
//   3) цифры/спецсимволы, похожие на буквы, заменяются на буквы (0 -> о,
//      1 -> и, 3 -> з, 4 -> ч, 6 -> б, @ -> а, $ -> с, ! -> и);
//   4) оставшиеся латинские буквы транслитерируются по звучанию (hui/pizda/
//      blya/suka читаются как русские слова, а не по внешнему виду букв);
//   5) три и более повторов одной буквы схлопываются в одну ("сууукаа" -> "сука").
//
// Это защита "на глаз", не идеальный NLP-фильтр — список корней в
// blockedWords.js можно расширять по мере необходимости.

import { BLOCKED_ROOTS_RU, BLOCKED_ROOTS_EN, SAFE_SUBSTRINGS_RU } from "../data/blockedWords.js";

const MULTI_CHAR_TO_CYRILLIC = [
  ["shch", "щ"],
  ["sch", "щ"],
  ["tts", "ц"],
  ["dzh", "ж"],
  ["yo", "ё"],
  ["jo", "ё"],
  ["ya", "я"],
  ["ja", "я"],
  ["yu", "ю"],
  ["ju", "ю"],
  ["ch", "ч"],
  ["sh", "ш"],
  ["kh", "х"],
  ["zh", "ж"],
  ["ts", "ц"],
  ["tt", "п"],
  ["uy", "уй"], // частая транслитерация "-уй" (huy, hui и т.п.)
];

const DIGIT_SYMBOL_TO_CYRILLIC = {
  "0": "о",
  "1": "и",
  "3": "з",
  "4": "ч",
  "6": "б",
  "@": "а",
  $: "с",
  "!": "и",
};

// Транслитерация по звучанию (так реально пишут мат латиницей: "hui",
// "pizda", "blya", "suka") — приоритет у звука, а не у визуального сходства
// буквы (иначе "p"->"р" вместо "п" не поймает "pizda").
const LATIN_TO_CYRILLIC = {
  a: "а",
  b: "б",
  c: "с",
  d: "д",
  e: "е",
  f: "ф",
  g: "г",
  h: "х",
  i: "и",
  j: "й",
  k: "к",
  l: "л",
  m: "м",
  n: "н",
  o: "о",
  p: "п",
  q: "к",
  r: "р",
  s: "с",
  t: "т",
  u: "у",
  v: "в",
  w: "в",
  x: "х",
  y: "у",
  z: "з",
};

const DIGIT_TO_LATIN = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

function stripSeparators(s) {
  return s.replace(/[\s_.-]+/g, "");
}

function collapseRepeats(s) {
  return s.replace(/(.)\1{2,}/g, "$1");
}

/** Нормализация в сторону кириллицы — ловит обход русского мата. */
function normalizeCyrillic(raw) {
  let s = raw.toLowerCase().replace(/ё/g, "е");
  s = stripSeparators(s);
  for (const [from, to] of MULTI_CHAR_TO_CYRILLIC) {
    s = s.split(from).join(to);
  }
  s = s.replace(/[0134689@$!]/g, (ch) => DIGIT_SYMBOL_TO_CYRILLIC[ch] ?? ch);
  s = s.replace(/[a-z]/g, (ch) => LATIN_TO_CYRILLIC[ch] ?? ch);
  s = collapseRepeats(s);
  // "хлеб", "погреб" и т.п. — не мат, вырезаем, чтобы не словить "еб" в них.
  for (const safe of SAFE_SUBSTRINGS_RU) {
    s = s.split(safe).join("");
  }
  return s;
}

/** Нормализация в сторону латиницы — ловит обход английской брани. */
function normalizeLatin(raw) {
  let s = raw.toLowerCase();
  s = stripSeparators(s);
  s = s.replace(/[013457@$]/g, (ch) => DIGIT_TO_LATIN[ch] ?? ch);
  return collapseRepeats(s);
}

function matchesAny(normalized, roots) {
  return roots.some((root) => normalized.includes(root));
}

/** true, если имя пользователя похоже на нецензурное/оскорбительное. */
export function isBlockedUsername(username) {
  if (typeof username !== "string" || !username) return false;
  return (
    matchesAny(normalizeCyrillic(username), BLOCKED_ROOTS_RU) ||
    matchesAny(normalizeLatin(username), BLOCKED_ROOTS_EN)
  );
}

// Экспортируем нормализацию отдельно — пригодится для юнит-тестов.
export const __internal = { normalizeCyrillic, normalizeLatin };
