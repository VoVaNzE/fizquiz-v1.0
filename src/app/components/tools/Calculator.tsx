import { useState } from "react";
import { evalExpression, formatNumber } from "./evalExpression";

const KEYS: { label: string; ins?: string; act?: "eq" | "clear" | "back" | "deg" | "x2" }[] = [
  { label: "DEG", act: "deg" },
  { label: "(", ins: "(" },
  { label: ")", ins: ")" },
  { label: "⌫", act: "back" },
  { label: "C", act: "clear" },

  { label: "sin", ins: "sin(" },
  { label: "cos", ins: "cos(" },
  { label: "tan", ins: "tan(" },
  { label: "ln", ins: "ln(" },
  { label: "lg", ins: "lg(" },

  { label: "7", ins: "7" },
  { label: "8", ins: "8" },
  { label: "9", ins: "9" },
  { label: "÷", ins: "÷" },
  { label: "√", ins: "√(" },

  { label: "4", ins: "4" },
  { label: "5", ins: "5" },
  { label: "6", ins: "6" },
  { label: "×", ins: "×" },
  { label: "^", ins: "^" },

  { label: "1", ins: "1" },
  { label: "2", ins: "2" },
  { label: "3", ins: "3" },
  { label: "−", ins: "-" },
  { label: "π", ins: "π" },

  { label: "0", ins: "0" },
  { label: ".", ins: "." },
  { label: "x²", act: "x2" },
  { label: "+", ins: "+" },
  { label: "=", act: "eq" },
];

export function Calculator() {
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [deg, setDeg] = useState(true);
  const [justEvaluated, setJustEvaluated] = useState(false);

  const compute = (src: string) => {
    try {
      const v = evalExpression(src, deg);
      setResult(formatNumber(v));
      setError(false);
      return formatNumber(v);
    } catch (e) {
      setResult(e instanceof Error ? e.message : "Ошибка");
      setError(true);
      return null;
    }
  };

  const press = (key: (typeof KEYS)[number]) => {
    if (key.act === "deg") {
      setDeg((d) => !d);
      return;
    }
    if (key.act === "clear") {
      setExpr("");
      setResult(null);
      setError(false);
      setJustEvaluated(false);
      return;
    }
    if (key.act === "back") {
      setExpr((e) => e.slice(0, -1));
      setJustEvaluated(false);
      return;
    }
    if (key.act === "eq") {
      const out = compute(expr);
      if (out !== null) {
        setExpr(out);
        setJustEvaluated(true);
      }
      return;
    }
    if (key.act === "x2") {
      setExpr((e) => (justEvaluated ? e : e) + "^2");
      setJustEvaluated(false);
      return;
    }

    const ins = key.ins!;
    setExpr((e) => {
      // после "=" цифра начинает новое выражение, оператор — продолжает
      if (justEvaluated) {
        return /[0-9.π√(]/.test(ins) || /^(sin|cos|tan|ln|lg)\($/.test(ins) ? ins : e + ins;
      }
      return e + ins;
    });
    setJustEvaluated(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-lg border border-border bg-background p-2">
        <input
          value={expr}
          onChange={(e) => {
            setExpr(e.target.value);
            setJustEvaluated(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") press({ label: "=", act: "eq" });
          }}
          inputMode="none"
          placeholder="0"
          className="w-full bg-transparent text-right font-mono text-lg outline-none"
          aria-label="Выражение"
        />
        <div
          className={`min-h-5 text-right font-mono text-sm ${
            error ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {result !== null && (error ? result : `= ${result}`)}
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {KEYS.map((key) => {
          const isEq = key.act === "eq";
          const isOp = key.ins && "÷×-+^".includes(key.ins);
          const isDeg = key.act === "deg";
          return (
            <button
              key={key.label}
              type="button"
              onClick={() => press(key)}
              title={isDeg ? "Единицы углов для sin, cos, tan. Нажмите, чтобы переключить" : undefined}
              className={`h-9 rounded-md border text-sm transition-colors ${
                isEq
                  ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
                  : isDeg
                  ? "border-border bg-secondary text-xs text-secondary-foreground"
                  : isOp
                  ? "border-border bg-muted hover:bg-accent"
                  : "border-border bg-background hover:bg-muted"
              }`}
            >
              {isDeg ? (deg ? "град" : "рад") : key.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
