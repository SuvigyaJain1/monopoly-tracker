import { type Player } from '../db'
import { usePlayers } from '../hooks/useGame'
import { fmt } from '../utils/format'

export function BalancesScreen() {
  const players = usePlayers()
  const sorted = [...players].sort((a: Player, b: Player) => b.balance - a.balance)
  const total = players.reduce((s: number, p: Player) => s + p.balance, 0)

  return (
    <div className="min-h-screen bg-green-950 pb-24 pt-6">
      <div className="mx-auto max-w-md px-4">
        <h2 className="mb-4 text-2xl font-extrabold text-yellow-400">Balances</h2>

        {players.length === 0 ? (
          <p className="text-center text-green-500 mt-12">No players yet. Set up a game first.</p>
        ) : (
          <>
            {sorted.map((p, i) => (
              <div
                key={p.id}
                className={`mb-2 flex items-center gap-3 rounded-2xl px-4 py-4 ${
                  i === 0 ? 'bg-yellow-400/10 ring-1 ring-yellow-400' : 'bg-green-900'
                }`}
              >
                <span className="w-6 text-center text-sm font-bold text-green-500">
                  {i + 1}
                </span>
                <span className="text-2xl">{p.avatar}</span>
                <div className="flex-1">
                  <p className="font-semibold text-white">{p.name}</p>
                  {i === 0 && <p className="text-xs text-yellow-400">Leading 👑</p>}
                </div>
                <div className="text-right">
                  <p className={`text-xl font-extrabold ${p.balance < 0 ? 'text-red-400' : 'text-white'}`}>
                    {fmt(p.balance)}
                  </p>
                  {p.balance < 0 && <p className="text-xs text-red-400">Bankrupt!</p>}
                </div>
              </div>
            ))}

            <div className="mt-4 rounded-2xl bg-green-900/50 px-4 py-3 text-center">
              <p className="text-xs text-green-500">Total money in play</p>
              <p className="text-lg font-bold text-green-300">{fmt(total)}</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
