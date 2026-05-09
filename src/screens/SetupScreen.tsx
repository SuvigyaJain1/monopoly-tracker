import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, type Player } from '../db'
import { useGame, usePlayers } from '../hooks/useGame'
import { useNFCWrite } from '../hooks/useNFC'
import { NFCOverlay } from '../components/NFCOverlay'
import { newId } from '../utils/id'
import { fmt } from '../utils/format'

const AVATARS = ['🎩', '🚗', '🛳️', '🐕', '🎸', '🏆', '🏠', '💎']

export function SetupScreen() {
  const navigate = useNavigate()
  const game = useGame()
  const players = usePlayers()
  const [newName, setNewName] = useState('')
  const [newAvatar, setNewAvatar] = useState(AVATARS[0])
  const [startingBalance, setStartingBalance] = useState(game?.startingBalance ?? 1500)
  const [writingFor, setWritingFor] = useState<Player | null>(null)
  const { state, error, write, reset } = useNFCWrite()

  async function addPlayer() {
    if (!newName.trim()) return
    const id = newId()
    await db.players.put({
      id,
      name: newName.trim(),
      avatar: newAvatar,
      balance: startingBalance,
      nfcTagId: null,
    })
    await db.game.update(1, { startingBalance })
    setNewName('')
  }

  async function removePlayer(id: string) {
    await db.players.delete(id)
  }

  async function assignTag(player: Player) {
    setWritingFor(player)
    await write(player.id)
    if (state !== 'error') {
      await db.players.update(player.id, { nfcTagId: player.id })
    }
  }

  function handleCancel() {
    reset()
    setWritingFor(null)
  }

  async function handleWriteDone() {
    if (writingFor) {
      await db.players.update(writingFor.id, { nfcTagId: writingFor.id })
    }
    reset()
    setWritingFor(null)
  }

  const canStart = players.length >= 2

  return (
    <div className="min-h-screen bg-green-950 pb-24 pt-4">
      {(state === 'writing' || state === 'error' || state === 'done') && writingFor && (
        <NFCOverlay
          label={state === 'done' ? `✅ Tag written for ${writingFor.name}!` : `Hold tag for ${writingFor.name}`}
          error={error}
          onCancel={handleCancel}
        />
      )}
      {state === 'done' && writingFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={handleWriteDone}>
          <div className="rounded-3xl bg-green-800 p-8 text-center">
            <p className="text-5xl">✅</p>
            <p className="mt-3 text-xl font-bold text-white">Tag written for {writingFor.name}!</p>
            <p className="mt-2 text-green-300">Tap to continue</p>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-md px-4">
        <h2 className="mb-6 text-2xl font-extrabold text-yellow-400">Game Setup</h2>

        <section className="mb-6 rounded-2xl bg-green-900 p-4">
          <label className="mb-2 block text-sm font-semibold text-green-300">Starting Balance</label>
          <div className="flex gap-2">
            {[1000, 1500, 2000].map(v => (
              <button
                key={v}
                onClick={() => setStartingBalance(v)}
                className={`flex-1 rounded-xl py-2 text-sm font-bold ${startingBalance === v ? 'bg-yellow-400 text-black' : 'bg-green-800 text-white'}`}
              >
                {fmt(v)}
              </button>
            ))}
            <input
              type="number"
              inputMode="numeric"
              value={startingBalance}
              onChange={e => setStartingBalance(parseInt(e.target.value) || 1500)}
              className="w-24 rounded-xl bg-green-800 px-2 py-2 text-center text-sm font-bold text-white outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>
        </section>

        <section className="mb-6 rounded-2xl bg-green-900 p-4">
          <label className="mb-2 block text-sm font-semibold text-green-300">Add Player</label>
          <div className="flex gap-2 flex-wrap mb-3">
            {AVATARS.map(a => (
              <button
                key={a}
                onClick={() => setNewAvatar(a)}
                className={`h-10 w-10 rounded-xl text-xl ${newAvatar === a ? 'bg-yellow-400' : 'bg-green-800'}`}
              >
                {a}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Player name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addPlayer()}
              className="flex-1 rounded-xl bg-green-800 px-3 py-3 text-base text-white placeholder-green-600 outline-none focus:ring-2 focus:ring-yellow-400"
            />
            <button
              onClick={addPlayer}
              disabled={!newName.trim()}
              className="rounded-xl bg-yellow-400 px-4 py-3 text-xl font-bold text-black disabled:opacity-40"
            >
              +
            </button>
          </div>
        </section>

        <section className="mb-6">
          {players.length === 0 && (
            <p className="text-center text-green-500">No players yet. Add at least 2 to start.</p>
          )}
          {players.map((p: Player) => (
            <div key={p.id} className="mb-2 flex items-center gap-3 rounded-2xl bg-green-900 px-4 py-3">
              <span className="text-2xl">{p.avatar}</span>
              <div className="flex-1">
                <p className="font-semibold text-white">{p.name}</p>
                <p className="text-xs text-green-400">
                  {p.nfcTagId ? '📡 Tag assigned' : 'No tag yet'} · {fmt(p.balance)}
                </p>
              </div>
              <button
                onClick={() => assignTag(p)}
                className="rounded-xl bg-green-700 px-3 py-2 text-sm font-semibold text-white"
              >
                {p.nfcTagId ? 'Re-write' : 'Write Tag'}
              </button>
              <button
                onClick={() => removePlayer(p.id)}
                className="rounded-xl bg-red-900/60 px-3 py-2 text-sm font-semibold text-red-300"
              >
                ✕
              </button>
            </div>
          ))}
        </section>

        <button
          disabled={!canStart}
          onClick={() => navigate('/game')}
          className="w-full rounded-2xl bg-yellow-400 py-5 text-xl font-bold text-black disabled:opacity-40"
        >
          Start Game ({players.length} players)
        </button>
      </div>
    </div>
  )
}
