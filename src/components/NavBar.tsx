import { useNavigate, useLocation } from 'react-router-dom'

const TABS = [
  { path: '/game', icon: '🏦', label: 'Bank' },
  { path: '/balances', icon: '💰', label: 'Balances' },
  { path: '/history', icon: '📜', label: 'History' },
  { path: '/setup', icon: '⚙️', label: 'Setup' },
]

export function NavBar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-green-800 bg-green-950 pb-safe">
      {TABS.map(tab => (
        <button
          key={tab.path}
          onClick={() => navigate(tab.path)}
          className={`flex flex-1 flex-col items-center gap-0.5 py-3 text-xs font-medium transition-colors ${
            pathname === tab.path ? 'text-yellow-400' : 'text-green-500'
          }`}
        >
          <span className="text-xl">{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
