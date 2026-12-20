import { Link } from "react-router";
import { Zap } from "lucide-react";

const SIZES = {
  sm: { icon: 15, box: "p-1.5", text: "text-lg" },
  md: { icon: 20, box: "p-2", text: "text-2xl" },
  lg: { icon: 30, box: "p-3", text: "text-4xl" },
};

/*
  Знак FizQuiz: Fiz(ика) + Quiz. Молния — и «электричество/энергия», и азарт
  квиза. variant="light" — для тёмных заливок (шапки разделов).
*/
export function Logo({
  size = "md",
  variant = "default",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  variant?: "default" | "light";
  className?: string;
}) {
  const { icon, box, text } = SIZES[size];
  const light = variant === "light";

  return (
    <Link
      to="/"
      aria-label="FizQuiz — на главную"
      className={`group inline-flex items-center gap-2 ${className}`}
    >
      <span
        className={`rounded-lg ${box} transition-transform group-hover:-rotate-6 ${
          light ? "bg-white/15 text-white" : "bg-primary text-primary-foreground"
        }`}
      >
        <Zap size={icon} fill="currentColor" strokeWidth={1.5} />
      </span>
      <span
        className={`font-display ${text} font-semibold leading-none tracking-tight`}
        style={{ fontFamily: "var(--font-display)" }}
      >
        <span className={light ? "text-white" : "text-primary"}>Fiz</span>
        <span className={light ? "text-white/70" : "text-foreground"}>Quiz</span>
      </span>
    </Link>
  );
}
