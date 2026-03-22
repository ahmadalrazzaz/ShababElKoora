interface TimerDisplayProps {
  totalSeconds: number      // live elapsed seconds (computed by MatchPage)
  durationSeconds: number   // match duration in seconds
  status: 'idle' | 'running' | 'paused'
}

function formatCountdown(remaining: number): string {
  const clamped = Math.max(0, remaining)
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function formatOvertime(excess: number): string {
  const m = Math.floor(excess / 60)
  const s = excess % 60
  return `+${m}:${String(s).padStart(2, '0')}`
}

export default function TimerDisplay({ totalSeconds, durationSeconds, status }: TimerDisplayProps) {
  const isOvertime = totalSeconds >= durationSeconds
  const remaining = durationSeconds - totalSeconds
  const overtime = totalSeconds - durationSeconds

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-3">
        <span
          className={[
            'text-5xl font-mono font-bold tabular-nums tracking-tight',
            isOvertime ? 'text-yellow-500' : 'text-text-primary',
            status === 'paused' ? 'opacity-60' : '',
          ].join(' ')}
          aria-live="off"
          aria-label={`Timer: ${isOvertime ? formatOvertime(overtime) : formatCountdown(remaining)}`}
        >
          {isOvertime ? formatCountdown(0) : formatCountdown(remaining)}
        </span>
        {isOvertime && (
          <span className="text-yellow-500 font-bold text-lg bg-yellow-500/10 px-2 py-0.5 rounded-lg">
            {formatOvertime(overtime)}
          </span>
        )}
      </div>
      {status === 'paused' && (
        <span className="text-xs text-muted uppercase tracking-wider">Paused</span>
      )}
    </div>
  )
}
