export function Gauge({ score }: { score: number }) {
  const c = 2 * Math.PI * 42;
  const color = score >= 75 ? ["#22c55e", "#16a34a"] : score >= 40 ? ["#f59e0b", "#d97706"] : ["#f43f5e", "#e11d48"];
  return (
    <svg viewBox="0 0 100 100" className="h-28 w-28" role="img" aria-label={`Readiness ${score} of 100`}>
      <defs>
        <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color[0]} />
          <stop offset="100%" stopColor={color[1]} />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="9" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="url(#gauge-grad)" strokeWidth="9" strokeLinecap="round"
        strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 50 50)" />
      <text x="50" y="55" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f172a">{score}</text>
    </svg>
  );
}
