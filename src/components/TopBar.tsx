import { useThemeStore } from '../store/themeStore'
import { useSessionStore } from '../store/sessionStore'

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

interface TopBarProps {
  title?: string
}

export default function TopBar({ title }: TopBarProps) {
  const { theme, toggleTheme } = useThemeStore()
  const { session } = useSessionStore()

  const completed = session?.matches.filter(m => m.status === 'completed').length ?? 0
  const total = session?.matches.length ?? 0
  const progress = total > 0 ? (completed / total) * 100 : 0

  return (
    <header className="sticky top-0 bg-surface border-b border-border z-40">
      <div className="flex items-center justify-between px-4 h-14 max-w-lg mx-auto">
        <h1 className="text-base font-semibold truncate">
          {title ?? (session ? `Match ${completed + 1} of ${total}` : 'Shabab El Koora')}
        </h1>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-muted hover:text-text-primary transition-colors"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
      {session && total > 0 && (
        <div className="h-1 bg-border">
          <div
            className="h-1 bg-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </header>
  )
}
