import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useThemeStore } from './store/themeStore'
import { useAuthStore } from './store/authStore'
import { useSessionStore } from './store/sessionStore'
import { useHistoryStore } from './store/historyStore'
import { usePlayerStore } from './store/playerStore'
import { startRealtimeSync } from './sync/syncService'
// useSessionStore/useHistoryStore/usePlayerStore used via .getState() in realtime callbacks
import TopBar from './components/TopBar'
import BottomNav from './components/BottomNav'
import HomePage from './pages/HomePage'
import SetupPage from './pages/SetupPage'
import TeamsPage from './pages/TeamsPage'
import SchedulePage from './pages/SchedulePage'
import MatchPage from './pages/MatchPage'
import StandingsPage from './pages/StandingsPage'
import HistoryPage from './pages/HistoryPage'
import HistoryDetailPage from './pages/HistoryDetailPage'
import PlayersPage from './pages/PlayersPage'
import Toast from './components/Toast'
import AuthGate from './components/AuthGate'

export default function App() {
  const { theme } = useThemeStore()
  const { mode, pin } = useAuthStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    if (mode !== 'synced' || !pin) return
    const stop = startRealtimeSync(pin, {
      onSessionUpdate: (s) => useSessionStore.getState().applyRemoteSession(s),
      onSessionDelete: (id) => useSessionStore.getState().applyRemoteSessionDelete(id),
      onHistoryUpsert: (e) => useHistoryStore.getState().applyRemoteEntry(e),
      onHistoryDelete: (id) => useHistoryStore.getState().applyRemoteEntryDelete(id),
      onPlayerUpsert: (p) => usePlayerStore.getState().applyRemotePlayer(p),
      onPlayerDelete: (id) => usePlayerStore.getState().applyRemotePlayerDelete(id),
    })
    return stop
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, pin])

  return (
    <BrowserRouter>
      <div className="bg-bg min-h-dvh text-text-primary font-sans">
        <TopBar />
        <main className="pb-20 pt-2 max-w-lg mx-auto px-4 transition-[padding]">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/session/setup" element={<SetupPage />} />
            <Route path="/session/teams" element={<TeamsPage />} />
            <Route path="/session/schedule" element={<SchedulePage />} />
            <Route path="/session/match/:matchId" element={<MatchPage />} />
            <Route path="/session/standings" element={<StandingsPage />} />
            <Route path="/players" element={<PlayersPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/history/:id" element={<HistoryDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <BottomNav />
        <Toast />
        <AuthGate />
      </div>
    </BrowserRouter>
  )
}
