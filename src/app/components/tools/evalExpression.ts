// Небольшой безопасный вычислитель выражений (без eval).
// Поддерживает: + - * / ^, скобки, унарный минус, числа с точкой/запятой,
// константы pi e, функции sqrt sin cos tan asin acos atan ln lg exp abs.
// Тригонометрия — в градусах или радианах (флаг deg).

type Tok =
  | { t: "num"; v: number }
  | { t: "op"; v: string }
  | { t: "lp" }
  | { t: "rp" }
  | { t: "id"; v: string };

const FUNCS = new Set([
  "sqrt", "sin", "cos", "tan", "asin", "acos", "atan", "ln", "lg", "log", "exp", "abs",
]);

function tokenize(src: string): Tok[] {
  const s = src.replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  const toks: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " " || c === "\t") { i++; continue; }
    if (c >= "0" && c <= "9") {
      let j = i + 1;
      while (j < s.length && ((s[j] >= "0" && s[j] <= "9") || s[j] === ".")) j++;
      toks.push({ t: "num", v: parseFloat(s.slice(i, j)) });
      i = j;
      continue;
    }
    if (c === ".") {
      let j = i + 1;
      while (j < s.length && s[j] >= "0" && s[j] <= "9") j++;
      toks.push({ t: "num", v: parseFloat(s.slice(i, j)) });
      i = j;
      continue;
    }
    if ("+-*/^".includes(c)) { toks.push({ t: "op", v: c }); i++; continue; }
    if (c === "(") { toks.push({ t: "lp" }); i++; continue; }
    if (c === ")") { toks.push({ t: "rp" }); i++; continue; }
    if (/[a-zπ√]/i.test(c)) {
      if (c === "π") { toks.push({ t: "id", v: "pi" }); i++; continue; }
      if (c === "√") { toks.push({ t: "id", v: "sqrt" }); i++; continue; }
      let j = i + 1;
      while (j < s.length && /[a-z]/i.test(s[j])) j++;
      toks.push({ t: "id", v: s.slice(i, j).toLowerCase() });
      i = j;
      continue;
    }
    throw new Error(`Непонятный символ: ${c}`);
  }
  return toks;
}

export function evalExpression(src: string, deg = true): number {
  const toks = tokenize(src);
  let pos = 0;
  const peek = () => toks[pos];
  const eat = () => toks[pos++];

  const toRad = (x: number) => (deg ? (x * Math.PI) / 180 : x);
  const fromRad = (x: number) => (deg ? (x * 180) / Math.PI : x);

  function applyFunc(name: string, x: number): number {
    switch (name) {
      case "sqrt": return Math.sqrt(x);
      case "sin": return Math.sin(toRad(x));
      case "cos": return Math.cos(toRad(x));
      case "tan": return Math.tan(toRad(x));
      case "asin": return fromRad(Math.asin(x));
      case "acos": return fromRad(Math.acos(x));
      case "atan": return fromRad(Math.atan(x));
      case "ln": return Math.log(x);
      case "lg": case "log": return Math.log10(x);
      case "exp": return Math.exp(x);
      case "abs": return Math.abs(x);
      default: throw new Error(`Неизвестная функция: ${name}`);
    }
  }

  function parseExpr(): number {
    let left = parseTerm();
    while (peek() && peek().t === "op" && ((peek() as any).v === "+" || (peek() as any).v === "-")) {
      const op = (eat() as any).v;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() && peek().t === "op" && ((peek() as any).v === "*" || (peek() as any).v === "/")) {
      const op = (eat() as any).v;
      const right = parsePower();
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() && peek().t === "op" && (peek() as any).v === "^") {
      eat();
      return Math.pow(base, parsePower());
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() && peek().t === "op" && ((peek() as any).v === "-" || (peek() as any).v === "+")) {
      const op = (eat() as any).v;
      const val = parseUnary();
      return op === "-" ? -val : val;
    }
    return parseAtom();
  }

  function parseAtom(): number {
    const tok = peek();
    if (!tok) throw new Error("Выражение оборвано");
    if (tok.t === "num") { eat(); return tok.v; }
    if (tok.t === "lp") {
      eat();
      const val = parseExpr();
      if (!peek() || peek().t !== "rp") throw new Error("Нет закрывающей скобки");
      eat();
      return val;
    }
    if (tok.t === "id") {
      eat();
      if (tok.v === "pi") return Math.PI;
      if (tok.v === "e") return Math.E;
      if (FUNCS.has(tok.v)) {
        if (!peek() || peek().t !== "lp") throw new Error(`Нужны скобки после ${tok.v}`);
        eat();
        const arg = parseExpr();
        if (!peek() || peek().t !== "rp") throw new Error("Нет закрывающей скобки");
        eat();
        return applyFunc(tok.v, arg);
      }
      throw new Error(`Неизвестное имя: ${tok.v}`);
    }
    throw new Error("Неожиданный символ в выражении");
  }

  const result = parseExpr();
  if (pos < toks.length) throw new Error("Лишние символы в конце");
  if (!Number.isFinite(result)) throw new Error("Результат не определён");
  return result;
}

/** Аккуратно форматирует число: убирает хвосты, но не теряет точность. */
export function formatNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  const rounded = Math.round(n * 1e10) / 1e10;
  let s = String(rounded);
  if (s.includes("e") || s.replace("-", "").length > 12) s = n.toPrecision(10);
  return s.replace(/\.?0+$/, "");
}
