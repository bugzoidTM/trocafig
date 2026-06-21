export function ProgressRing({
  value,
  total,
  size = 28,
  stroke = 3,
  color = "#9AE600",
}: {
  value: number;
  total: number;
  size?: number;
  stroke?: number;
  color?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#262626"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        style={{ transition: "stroke-dashoffset 250ms cubic-bezier(0.2,0.8,0.2,1)" }}
      />
    </svg>
  );
}

export function ProgressBar({
  value,
  total,
  color = "#9AE600",
  className = "",
}: {
  value: number;
  total: number;
  color?: string;
  className?: string;
}) {
  const pct = total > 0 ? Math.min(100, (value / total) * 100) : 0;
  return (
    <div className={`h-1.5 w-full rounded-full bg-line overflow-hidden ${className}`}>
      <div
        className="h-full rounded-full"
        style={{
          width: `${pct}%`,
          backgroundColor: color,
          transition: "width 300ms cubic-bezier(0.2,0.8,0.2,1)",
        }}
      />
    </div>
  );
}
