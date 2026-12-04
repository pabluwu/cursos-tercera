interface Props { pct: number; size?: number; stroke?: number; label?: boolean }

export default function ProgressRing({ pct, size = 56, stroke = 6, label = true }: Props) {
  const p = Math.max(0, Math.min(100, Math.round(pct)))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${p}% completado`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)}
          className={p >= 100 ? 'stroke-ok' : 'stroke-ember'}
          style={{ transition: 'stroke-dashoffset .6s ease' }}
        />
      </svg>
      {label && (
        <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-bold">{p}%</span>
      )}
    </div>
  )
}
