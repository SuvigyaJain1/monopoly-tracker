import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { NavBar } from './components/NavBar'
import { LobbyScreen } from './screens/LobbyScreen'
import { SetupScreen } from './screens/SetupScreen'
import { GameScreen } from './screens/GameScreen'
import { BalancesScreen } from './screens/BalancesScreen'
import { HistoryScreen } from './screens/HistoryScreen'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LobbyScreen />} />
        <Route
          path="/*"
          element={
            <div className="min-h-screen bg-green-950 text-white">
              <Routes>
                <Route path="/setup" element={<SetupScreen />} />
                <Route path="/game" element={<GameScreen />} />
                <Route path="/balances" element={<BalancesScreen />} />
                <Route path="/history" element={<HistoryScreen />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <NavBar />
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
