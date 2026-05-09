import { useNavigate } from 'react-router-dom'
import { useGame, usePlayers } from '../hooks/useGame'
import { db } from '../db'

export function LobbyScreen() {
  const navigate = useNavigate()
  const game = useGame()
  const players = usePlayers()

  async function startNewGame() {
    await db.game.put({ id: 1, startedAt: new Date(), startingBalance: 1500, status: 'active' })
    navigate('/setup')
  }

  async function continueGame() {
    navigate('/game')
  }

  async function resetGame() {
    const starting = game?.startingBalance ?? 1500
    await db.transactions.clear()
    await db.players.toCollection().modify({ balance: starting })
    await db.game.put({ id: 1, startedAt: new Date(), startingBalance: starting, status: 'active' })
    navigate('/game')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-green-950 p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="text-7xl">🎩</span>
        <h1 className="text-4xl font-extrabold tracking-tight text-yellow-400">Monopoly Tracker</h1>
        <p className="text-base text-green-400">NFC-powered money management</p>
      </div>

      <div className="flex w-full max-w-sm flex-col gap-4">
        {game?.status === 'active' && players.length > 0 ? (
          <>
            <button
              onClick={continueGame}
              className="rounded-2xl bg-yellow-400 py-5 text-xl font-bold text-black shadow-lg"
            >
              Continue Game
            </button>
            <button
              onClick={resetGame}
              className="rounded-2xl bg-green-800 py-4 text-base font-semibold text-white"
            >
              New Game (keep players)
            </button>
            <button
              onClick={startNewGame}
              className="rounded-2xl bg-green-900 py-4 text-base font-semibold text-green-300"
            >
              New Game + New Players
            </button>
          </>
        ) : (
          <button
            onClick={startNewGame}
            className="rounded-2xl bg-yellow-400 py-5 text-xl font-bold text-black shadow-lg"
          >
            Start New Game
          </button>
        )}
      </div>
    </div>
  )
}
