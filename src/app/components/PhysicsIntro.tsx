/*
  Стартовая анимация главной: «атом» справа от заголовка — три орбиты
  электронов вокруг ядра-молнии (тот же знак, что в логотипе FizQuiz).
  Чисто декоративный слой: pointer-events нет, от скринридеров скрыт,
  на узких экранах не показывается. Уважает prefers-reduced-motion
  (глобальное правило в theme.css гасит бесконечные анимации).
*/
export function PhysicsIntro() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-[46%] items-center justify-end overflow-hidden lg:flex"
    >
      <svg
        viewBox="0 0 240 240"
        className="fq-atom h-[124%] w-auto translate-x-[20%] text-white/90"
      >
        {/* мягкое свечение ядра */}
        <circle
          className="fq-atom__glow"
          cx="120"
          cy="120"
          r="26"
          fill="currentColor"
          opacity="0.32"
          style={{ filter: "blur(15px)" }}
        />

        {/* три орбиты — наклонены друг относительно друга */}
        {[
          { rot: 0, e: "" },
          { rot: 60, e: "fq-atom__electron--2" },
          { rot: 120, e: "fq-atom__electron--3" },
        ].map(({ rot, e }) => (
          <g key={rot} transform={`rotate(${rot} 120 120)`}>
            <ellipse
              cx="120"
              cy="120"
              rx="96"
              ry="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              opacity="0.32"
            />
            <circle
              className={`fq-atom__electron ${e}`}
              r="5.5"
              fill="currentColor"
            />
          </g>
        ))}

        {/* ядро — молния из логотипа */}
        <path
          className="fq-atom__bolt"
          d="M129 88 L104 126 h16 l-9 30 30 -42 h-16 z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
