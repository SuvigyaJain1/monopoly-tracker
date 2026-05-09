import { useState } from 'react'
import { db, type Player, type Transaction } from '../db'
import { usePlayers, useTransactions } from '../hooks/useGame'
import { fmt } from '../utils/format'
import { Toast } from '../components/Toast'

export function HistoryScreen() {
  const transactions = useTransactions()
  const players = usePlayers()
  const [undoToast, setUndoToast] = useState<{ txId: string; message: string } | null>(null)

  const name = (id: string) => {
    if (id === 'bank') return '🏦 Bank'
    const p = players.find((p: Player) => p.id === id)
    return p ? `${p.avatar} ${p.name}` : '?'
  }

  async function undoTx(txId: string) {
    const tx = await db.transactions.get(txId)
    if (!tx) return
    await db.transaction('rw', db.players, db.transactions, async () => {
      if (tx.fromId !== 'bank') await db.players.where('id').equals(tx.fromId).modify((p: Player) => { p.balance += tx.amount })
      if (tx.toId !== 'bank') await db.players.where('id').equals(tx.toId).modify((p: Player) => { p.balance -= tx.amount })
      await db.transactions.delete(txId)
    })
    setUndoToast(null)
  }

  async function exportJSON() {
    const data = { players, transactions }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `monopoly-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-green-950 pb-24 pt-6">
      <div className="mx-auto max-w-md px-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-extrabold text-yellow-400">History</h2>
          <button
            onClick={exportJSON}
            className="rounded-xl bg-green-800 px-3 py-2 text-sm font-semibold text-white"
          >
            Export JSON
          </button>
        </div>

        {transactions.length === 0 ? (
          <p className="mt-12 text-center text-green-500">No transactions yet.</p>
        ) : (
          transactions.map((tx: Transaction) => (
            <div key={tx.id} className="mb-2 rounded-2xl bg-green-900 px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">
                    {name(tx.fromId)} → {name(tx.toId)}
                  </p>
                  <p className="text-xs text-green-500 mt-0.5">
                    {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {tx.note && ` · ${tx.note}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-white">{fmt(tx.amount)}</span>
                  <button
                    onClick={() =>
                      setUndoToast({
                        txId: tx.id,
                        message: `Undo: ${name(tx.fromId)} → ${name(tx.toId)} ${fmt(tx.amount)}`,
                      })
                    }
                    className="rounded-lg bg-green-800 px-2 py-1 text-xs text-green-300"
                  >
                    Undo
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {undoToast && (
        <Toast
          message={undoToast.message}
          onUndo={() => undoTx(undoToast.txId)}
          onDismiss={() => setUndoToast(null)}
        />
      )}
    </div>
  )
}
