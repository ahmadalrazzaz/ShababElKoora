interface PlayerAvatarProps {
  name: string
  photo?: string
  size?: number
}

const COLORS = [
  'hsl(142,70%,35%)', 'hsl(217,70%,45%)', 'hsl(271,70%,45%)',
  'hsl(27,70%,45%)',  'hsl(340,70%,45%)', 'hsl(180,60%,35%)',
]

function getColor(name: string): string {
  const idx = (name.length > 0 ? name.charCodeAt(0) : 0) % COLORS.length
  return COLORS[idx]
}

function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .filter(w => w.length > 0)
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '?'
  )
}

export default function PlayerAvatar({ name, photo, size = 32 }: PlayerAvatarProps) {
  if (photo) {
    return (
      <img
        src={photo}
        alt={name}
        className="rounded-full object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-bold shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.38, background: getColor(name) }}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  )
}
