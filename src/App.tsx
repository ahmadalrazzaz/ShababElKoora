import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useThemeStore } from './store/themeStore'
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

export default function App() {
  const { theme } = useThemeStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <BrowserRouter>
      <div className="bg-bg min-h-dvh text-text-primary font-sans">
        <TopBar />
        <main className="pb-20 pt-2 max-w-lg mx-auto px-4">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/session/setup" element={<SetupPage />} />
            <Route path="/session/teams" element={<TeamsPage />} />
            <Route path="/session/schedule" element={<SchedulePage />} />
            <Route path="/session/match/:matchId" element={<MatchPage />} />
            <Route path="/session/standings" element={<StandingsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/history/:id" element={<HistoryDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <BottomNav />
      </div>
    </BrowserRouter>
  )
}
