interface ScoreControlProps {
  teamName: string
  score: number
  onIncrement: () => void
  onDecrement: () => void
  align: 'left' | 'right'
}

export default function ScoreControl({
  teamName,
  score,
  onIncrement,
  onDecrement,
  align,
}: ScoreControlProps) {
  return (
    <div className={`flex flex-col items-center gap-3 flex-1 ${align === 'right' ? '' : ''}`}>
      <span className="text-sm font-medium text-muted text-center truncate w-full text-center px-1">
        {teamName}
      </span>
      <span
        key={score}
        className="text-7xl font-bold tabular-nums leading-none animate-score-pop"
        aria-live="polite"
        aria-label={`${teamName} score: ${score}`}
      >
        {score}
      </span>
      <div className="flex gap-3">
        <button
          onClick={onDecrement}
          disabled={score === 0}
          className="w-[72px] h-[72px] rounded-2xl bg-surface border border-border text-2xl font-bold
                     disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-transform
                     flex items-center justify-center"
          aria-label={`${teamName} goal minus`}
        >
          −
        </button>
        <button
          onClick={onIncrement}
          className="w-[72px] h-[72px] rounded-2xl bg-primary text-white text-2xl font-bold
                     active:scale-95 transition-transform flex items-center justify-center"
          aria-label={`${teamName} goal plus`}
        >
          +
        </button>
      </div>
    </div>
  )
}
