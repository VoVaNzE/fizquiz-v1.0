import { useEffect, useRef, useState } from "react";
import { Calculator as CalcIcon, PencilRuler, X, GripVertical } from "lucide-react";
import { Calculator } from "./Calculator";
import { Scratchpad } from "./Scratchpad";

type Tab = "calc" | "draw";
type Size = { w: number; h: number };
const OPEN_KEY = "fizquiz_tools_open";
const TAB_KEY = "fizquiz_tools_tab";
const SIZE_KEY = "fizquiz_tools_size";

const MIN_W = 300;
const MIN_H = 300;
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/*
  Плавающая панель инструментов для решения задач: калькулятор и черновик.
  Не модальная. На широком экране перетаскивается за «ручку» и меняет размер
  за уголок снизу-слева — черновик тянется вместе с панелью. На телефоне
  прижата к низу на всю ширину. Обе вкладки в разметке всегда (скрытая — через
  visibility), чтобы рисунок и выражение не терялись при переключении.
*/
export function SolverTools() {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(OPEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [tab, setTab] = useState<Tab>(() => {
    try {
      return localStorage.getItem(TAB_KEY) === "draw" ? "draw" : "calc";
    } catch {
      return "calc";
    }
  });
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState<Size | null>(() => {
    try {
      const raw = localStorage.getItem(SIZE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return typeof s?.w === "number" && typeof s?.h === "number" ? s : null;
    } catch {
      return null;
    }
  });
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(OPEN_KEY, open ? "1" : "0");
    } catch {
      /* приватный режим — не критично */
    }
  }, [open]);
  useEffect(() => {
    try {
      localStorage.setItem(TAB_KEY, tab);
    } catch {
      /* ignore */
    }
  }, [tab]);
  useEffect(() => {
    try {
      if (size) localStorage.setItem(SIZE_KEY, JSON.stringify(size));
    } catch {
      /* ignore */
    }
  }, [size]);

  // Перетаскивание — только за «ручку», через window-слушатели, чтобы не
  // мешать кликам по вкладкам и крестику.
  const startDrag = (e: React.PointerEvent) => {
    if (window.innerWidth < 640 || !panelRef.current) return;
    e.preventDefault();
    const rect = panelRef.current.getBoundingClientRect();
    const off = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    const move = (ev: PointerEvent) => {
      const w = panelRef.current?.offsetWidth ?? MIN_W;
      const h = panelRef.current?.offsetHeight ?? MIN_H;
      setPos({
        x: clamp(ev.clientX - off.dx, 8, window.innerWidth - w - 8),
        y: clamp(ev.clientY - off.dy, 8, window.innerHeight - h - 8),
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // Изменение размера за уголок снизу-слева: правый-верхний угол панели
  // остаётся на месте, тянем ширину влево и высоту вниз.
  const startResize = (e: React.PointerEvent) => {
    if (window.innerWidth < 640 || !panelRef.current) return;
    e.preventDefault();
    const rect = panelRef.current.getBoundingClientRect();
    const right = rect.right;
    const top = rect.top;
    const move = (ev: PointerEvent) => {
      const w = clamp(right - ev.clientX, MIN_W, right - 8);
      const h = clamp(ev.clientY - top, MIN_H, window.innerHeight - top - 8);
      setSize({ w, h });
      setPos({ x: right - w, y: top });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm shadow-lg transition-transform hover:-translate-y-0.5"
        aria-label="Открыть инструменты"
      >
        <CalcIcon size={16} className="text-primary" />
        Инструменты
      </button>
    );
  }

  const style: React.CSSProperties = {};
  if (pos) {
    style.left = pos.x;
    style.top = pos.y;
    style.right = "auto";
    style.bottom = "auto";
  }
  if (size && typeof window !== "undefined" && window.innerWidth >= 640) {
    style.width = Math.min(size.w, window.innerWidth - 24);
    style.height = Math.min(size.h, window.innerHeight - 24);
  }

  return (
    <div
      ref={panelRef}
      style={style}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:h-[440px] sm:max-h-[calc(100vh-2rem)] sm:w-[360px] sm:rounded-2xl"
    >
      <div className="flex shrink-0 items-center gap-1 border-b border-border px-2 py-1.5">
        <span
          onPointerDown={startDrag}
          className="hidden shrink-0 cursor-move touch-none p-1 text-muted-foreground hover:text-foreground sm:block"
          aria-hidden
          title="Перетащить"
        >
          <GripVertical size={14} />
        </span>
        <div className="flex flex-1 gap-1">
          <button
            type="button"
            onClick={() => setTab("calc")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
              tab === "calc"
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <CalcIcon size={15} />
            Калькулятор
          </button>
          <button
            type="button"
            onClick={() => setTab("draw")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
              tab === "draw"
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <PencilRuler size={15} />
            Черновик
          </button>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
          aria-label="Закрыть"
        >
          <X size={16} />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col p-3">
        <div
          className={
            tab === "calc"
              ? "flex min-h-0 flex-1 flex-col overflow-y-auto"
              : "pointer-events-none invisible absolute inset-3 overflow-hidden"
          }
        >
          <Calculator />
        </div>
        <div
          className={
            tab === "draw"
              ? "flex min-h-0 flex-1 flex-col"
              : "pointer-events-none invisible absolute inset-3 flex flex-col overflow-hidden"
          }
        >
          <Scratchpad
            active={tab === "draw"}
            sizeSignal={size ? `${size.w}x${size.h}` : "default"}
          />
        </div>
      </div>

      {/* Уголок изменения размера — только на широком экране */}
      <span
        onPointerDown={startResize}
        title="Изменить размер"
        aria-hidden
        className="absolute bottom-0 left-0 hidden size-5 cursor-nesw-resize touch-none items-end justify-start p-1 sm:flex"
      >
        <svg viewBox="0 0 10 10" className="size-3 text-muted-foreground">
          <path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      </span>
    </div>
  );
}
