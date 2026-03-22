interface PlayerChipProps {
  name: string
  selected?: boolean
  onRemove?: () => void
  onClick?: () => void
}

export default function PlayerChip({ name, selected, onRemove, onClick }: PlayerChipProps) {
  return (
    <span
      onClick={onClick}
      className={[
        'inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium',
        'border transition-colors select-none',
        onClick ? 'cursor-pointer' : '',
        selected
          ? 'bg-primary/20 border-primary text-primary'
          : 'bg-surface border-border text-text-primary',
      ].join(' ')}
    >
      {name}
      {onRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          className="ml-1 text-muted hover:text-danger transition-colors leading-none"
          aria-label={`Remove ${name}`}
        >
          ×
        </button>
      )}
    </span>
  )
}
