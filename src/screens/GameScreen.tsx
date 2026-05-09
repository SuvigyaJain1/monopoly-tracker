import { useCallback, useState } from 'react'
import { db, type Player } from '../db'
import { usePlayers } from '../hooks/useGame'
import { useNFCRead } from '../hooks/useNFC'
import { NFCOverlay } from '../components/NFCOverlay'
import { AmountPicker } from '../components/AmountPicker'
import { Toast } from '../components/Toast'
import { fmt } from '../utils/format'
import { newId } from '../utils/id'
import { isNFCSupported } from '../utils/nfc'

type Step =
  | { kind: 'idle' }
  | { kind: 'scanning_first' }
  | { kind: 'choose_action'; player: Player }
  | { kind: 'pay_bank'; player: Player }
  | { kind: 'collect_bank'; player: Player }
  | { kind: 'pay_player_amount'; from: Player }
  | { kind: 'pay_player_scan'; from: Player; amount: number }

interface ToastData {
  message: string
  txId: string
  fromId: string
  toId: string
  amount: number
}

export function GameScreen() {
  const players = usePlayers()
  const [step, setStep] = useState<Step>({ kind: 'idle' })
  const [toast, setToast] = useState<ToastData | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)

  const resolvePlayer = useCallback(
    (tagId: string) => players.find((p: Player) => p.nfcTagId === tagId || p.id === tagId) ?? null,
    [players]
  )

  const handleFirstScan = useCallback(
    (tagId: string) => {
      const player = resolvePlayer(tagId)
      if (!player) { setScanError('Tag not recognised — set up this player in Setup.'); return }
      setScanError(null)
      setStep({ kind: 'choose_action', player })
      navigator.vibrate?.(50)
    },
    [resolvePlayer]
  )

  const handleSecondScan = useCallback(
    async (tagId: string, from: Player, amount: number) => {
      const to = resolvePlayer(tagId)
      if (!to) { setScanError('Tag not recognised.'); return }
      if (to.id === from.id) { setScanError("Can't pay yourself."); return }
      setScanError(null)
      await executeTransfer(from.id, to.id, amount, 'player→player')
      setStep({ kind: 'idle' })
    },
    [resolvePlayer]
  )

  const { state: nfcState1, scan: scan1, reset: reset1 } = useNFCRead(handleFirstScan)
  const [scanningSecond, setScanningSecond] = useState(false)

  async function executeTransfer(
    fromId: string,
    toId: string,
    amount: number,
    type: 'bank→player' | 'player→bank' | 'player→player'
  ) {
    const txId = newId()
    await db.transaction('rw', db.players, db.transactions, async () => {
      if (fromId !== 'bank') await db.players.where('id').equals(fromId).modify((p: Player) => { p.balance -= amount })
      if (toId !== 'bank') await db.players.where('id').equals(toId).modify((p: Player) => { p.balance += amount })
      await db.transactions.add({ id: txId, timestamp: new Date(), type, fromId, toId, amount })
    })
    navigator.vibrate?.([50, 50, 100])

    const fromName = fromId === 'bank' ? 'Bank' : players.find((p: Player) => p.id === fromId)?.name ?? '?'
    const toName = toId === 'bank' ? 'Bank' : players.find((p: Player) => p.id === toId)?.name ?? '?'
    setToast({ message: `${fromName} → ${toName}: ${fmt(amount)}`, txId, fromId, toId, amount })
  }

  async function handlePayBank(player: Player, amount: number) {
    await executeTransfer(player.id, 'bank', amount, 'player→bank')
    setStep({ kind: 'idle' })
  }

  async function handleCollectBank(player: Player, amount: number) {
    await executeTransfer('bank', player.id, amount, 'bank→player')
    setStep({ kind: 'idle' })
  }

  async function handleUndo() {
    if (!toast) return
    const tx = await db.transactions.get(toast.txId)
    if (!tx) return
    await db.transaction('rw', db.players, db.transactions, async () => {
      if (tx.fromId !== 'bank') await db.players.where('id').equals(tx.fromId).modify(p => { p.balance += tx.amount })
      if (tx.toId !== 'bank') await db.players.where('id').equals(tx.toId).modify(p => { p.balance -= tx.amount })
      await db.transactions.delete(tx.id)
    })
    setToast(null)
  }

  const startScan = () => {
    setStep({ kind: 'scanning_first' })
    setScanError(null)
    scan1()
  }

  const cancel = () => {
    reset1()
    setStep({ kind: 'idle' })
    setScanError(null)
    setScanningSecond(false)
  }

  if (!isNFCSupported()) {
    return (
      <ManualPickerFallback
        players={players}
        onTransfer={executeTransfer}
        toast={toast}
        onUndo={handleUndo}
        onDismissToast={() => setToast(null)}
      />
    )
  }

  return (
    <div className="min-h-screen bg-green-950 pb-24">
      {(nfcState1 === 'scanning' || scanError) && step.kind === 'scanning_first' && (
        <NFCOverlay label="Tap player's NFC tag" error={scanError} onCancel={cancel} />
      )}
      {scanningSecond && (
        <NFCOverlay label="Tap recipient's NFC tag" error={scanError} onCancel={cancel} />
      )}

      <div className="mx-auto max-w-md px-4 pt-6">
        <h2 className="mb-4 text-2xl font-extrabold text-yellow-400">Banker</h2>

        {step.kind === 'idle' && (
          <div className="flex flex-col items-center gap-6 pt-8">
            <p className="text-center text-green-400">Tap a player's NFC tag to begin a transaction</p>
            <button
              onClick={startScan}
              className="flex h-40 w-40 flex-col items-center justify-center gap-3 rounded-full bg-yellow-400 shadow-2xl active:scale-95"
            >
              <span className="text-5xl">📡</span>
              <span className="text-lg font-extrabold text-black">Tap Card</span>
            </button>
            <div className="mt-4 grid grid-cols-2 gap-3 w-full">
              {players.map(p => (
                <button
                  key={p.id}
                  onClick={() => setStep({ kind: 'choose_action', player: p })}
                  className="rounded-2xl bg-green-900 px-4 py-3 text-left"
                >
                  <span className="text-xl">{p.avatar}</span>
                  <p className="font-semibold text-white text-sm mt-1">{p.name}</p>
                  <p className="text-green-400 text-xs">{fmt(p.balance)}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step.kind === 'choose_action' && (
          <PlayerAction
            player={step.player}
            players={players}
            onPayBank={() => setStep({ kind: 'pay_bank', player: step.player })}
            onCollectBank={() => setStep({ kind: 'collect_bank', player: step.player })}
            onPayPlayer={() => setStep({ kind: 'pay_player_amount', from: step.player })}
            onBack={cancel}
          />
        )}

        {step.kind === 'pay_bank' && (
          <div className="flex flex-col gap-4">
            <BackBtn onClick={cancel} />
            <PlayerCard player={step.player} />
            <p className="text-center text-red-300 font-semibold">Paying Bank</p>
            <AmountPicker label="Amount to pay bank" onConfirm={amt => handlePayBank(step.player, amt)} />
          </div>
        )}

        {step.kind === 'collect_bank' && (
          <div className="flex flex-col gap-4">
            <BackBtn onClick={cancel} />
            <PlayerCard player={step.player} />
            <p className="text-center text-green-300 font-semibold">Collecting from Bank</p>
            <AmountPicker label="Amount from bank" onConfirm={amt => handleCollectBank(step.player, amt)} />
          </div>
        )}

        {step.kind === 'pay_player_amount' && (
          <div className="flex flex-col gap-4">
            <BackBtn onClick={cancel} />
            <PlayerCard player={step.from} />
            <p className="text-center text-yellow-300 font-semibold">Paying Another Player</p>
            <AmountPicker
              label="Amount to pay"
              onConfirm={amount => {
                setStep({ kind: 'pay_player_scan', from: step.from, amount })
                setScanningSecond(true)
                setScanError(null)
                // start second scan via a fresh NDEFReader
                startSecondScan(step.from, amount)
              }}
            />
          </div>
        )}

        {step.kind === 'pay_player_scan' && (
          <div className="flex flex-col gap-4">
            <BackBtn onClick={cancel} />
            <p className="text-center text-yellow-300 font-semibold">
              {fmt(step.amount)} — tap recipient's tag
            </p>
          </div>
        )}
      </div>

      {toast && (
        <Toast
          message={toast.message}
          onUndo={handleUndo}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  )

  function startSecondScan(from: Player, amount: number) {
    if (!isNFCSupported()) return
    const reader = new (window as any).NDEFReader()
    reader.scan().then(() => {
      reader.onreading = (event: any) => {
        setScanningSecond(false)
        for (const record of event.message.records) {
          if (record.recordType === 'text') {
            const text = new TextDecoder(record.encoding ?? 'utf-8').decode(record.data)
            const tagId = text.startsWith('mtag:') ? text.slice(5) : text
            handleSecondScan(tagId, from, amount)
            return
          }
        }
        setScanError('Could not read that tag.')
      }
      reader.onreadingerror = () => {
        setScanningSecond(false)
        setScanError('NFC read error.')
      }
    }).catch((e: Error) => {
      setScanningSecond(false)
      setScanError(e.message)
    })
  }
}

function PlayerCard({ player }: { player: Player }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-green-900 px-4 py-3">
      <span className="text-3xl">{player.avatar}</span>
      <div>
        <p className="font-bold text-white">{player.name}</p>
        <p className="text-green-300">{fmt(player.balance)}</p>
      </div>
    </div>
  )
}

function PlayerAction({
  player,
  players,
  onPayBank,
  onCollectBank,
  onPayPlayer,
  onBack,
}: {
  player: Player
  players: Player[]
  onPayBank: () => void
  onCollectBank: () => void
  onPayPlayer: () => void
  onBack: () => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <BackBtn onClick={onBack} />
      <PlayerCard player={player} />
      <div className="flex flex-col gap-3">
        <button
          onClick={onCollectBank}
          className="rounded-2xl bg-emerald-600 py-5 text-lg font-bold text-white"
        >
          🏦 Collect from Bank
        </button>
        <button
          onClick={onPayBank}
          className="rounded-2xl bg-red-800 py-5 text-lg font-bold text-white"
        >
          💸 Pay Bank
        </button>
        {players.length > 1 && (
          <button
            onClick={onPayPlayer}
            className="rounded-2xl bg-blue-800 py-5 text-lg font-bold text-white"
          >
            🤝 Pay Another Player
          </button>
        )}
      </div>
    </div>
  )
}

function BackBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1 text-sm text-green-400">
      ← Back
    </button>
  )
}

function ManualPickerFallback({
  players,
  onTransfer,
  toast,
  onUndo,
  onDismissToast,
}: {
  players: Player[]
  onTransfer: (fromId: string, toId: string, amount: number, type: any) => Promise<void>
  toast: ToastData | null
  onUndo: () => void
  onDismissToast: () => void
}) {
  const [selected, setSelected] = useState<Player | null>(null)
  const [mode, setMode] = useState<'action' | 'pay_bank' | 'collect_bank' | 'pay_player_amount' | 'pay_player_pick' | null>(null)
  const [amount, setAmount] = useState<number | null>(null)

  const cancel = () => { setSelected(null); setMode(null); setAmount(null) }

  return (
    <div className="min-h-screen bg-green-950 pb-24">
      <div className="mx-auto max-w-md px-4 pt-6">
        <div className="mb-4 rounded-2xl bg-yellow-900/30 px-4 py-2 text-sm text-yellow-300">
          ⚠️ NFC not available — using manual player selection
        </div>
        <h2 className="mb-4 text-2xl font-extrabold text-yellow-400">Banker</h2>

        {!selected && (
          <div className="grid grid-cols-2 gap-3">
            {players.map(p => (
              <button
                key={p.id}
                onClick={() => { setSelected(p); setMode('action') }}
                className="rounded-2xl bg-green-900 px-4 py-4 text-left"
              >
                <span className="text-2xl">{p.avatar}</span>
                <p className="font-semibold text-white mt-1">{p.name}</p>
                <p className="text-green-400 text-sm">{fmt(p.balance)}</p>
              </button>
            ))}
          </div>
        )}

        {selected && mode === 'action' && (
          <div className="flex flex-col gap-4">
            <button onClick={cancel} className="text-sm text-green-400">← Back</button>
            <div className="flex items-center gap-3 rounded-2xl bg-green-900 px-4 py-3">
              <span className="text-3xl">{selected.avatar}</span>
              <div><p className="font-bold text-white">{selected.name}</p><p className="text-green-300">{fmt(selected.balance)}</p></div>
            </div>
            <button onClick={() => setMode('collect_bank')} className="rounded-2xl bg-emerald-600 py-5 text-lg font-bold text-white">🏦 Collect from Bank</button>
            <button onClick={() => setMode('pay_bank')} className="rounded-2xl bg-red-800 py-5 text-lg font-bold text-white">💸 Pay Bank</button>
            {players.length > 1 && <button onClick={() => setMode('pay_player_amount')} className="rounded-2xl bg-blue-800 py-5 text-lg font-bold text-white">🤝 Pay Another Player</button>}
          </div>
        )}

        {selected && mode === 'pay_bank' && (
          <div className="flex flex-col gap-4">
            <button onClick={cancel} className="text-sm text-green-400">← Back</button>
            <AmountPicker label="Pay bank" onConfirm={async amt => { await onTransfer(selected.id, 'bank', amt, 'player→bank'); cancel() }} />
          </div>
        )}

        {selected && mode === 'collect_bank' && (
          <div className="flex flex-col gap-4">
            <button onClick={cancel} className="text-sm text-green-400">← Back</button>
            <AmountPicker label="Collect from bank" onConfirm={async amt => { await onTransfer('bank', selected.id, amt, 'bank→player'); cancel() }} />
          </div>
        )}

        {selected && mode === 'pay_player_amount' && (
          <div className="flex flex-col gap-4">
            <button onClick={cancel} className="text-sm text-green-400">← Back</button>
            <AmountPicker label="Amount to pay" onConfirm={amt => { setAmount(amt); setMode('pay_player_pick') }} />
          </div>
        )}

        {selected && mode === 'pay_player_pick' && amount && (
          <div className="flex flex-col gap-4">
            <button onClick={cancel} className="text-sm text-green-400">← Back</button>
            <p className="text-center text-yellow-300 font-semibold">Pay {fmt(amount)} to…</p>
            {players.filter(p => p.id !== selected.id).map(p => (
              <button
                key={p.id}
                onClick={async () => { await onTransfer(selected.id, p.id, amount, 'player→player'); cancel() }}
                className="flex items-center gap-3 rounded-2xl bg-green-900 px-4 py-4"
              >
                <span className="text-2xl">{p.avatar}</span>
                <div className="text-left">
                  <p className="font-semibold text-white">{p.name}</p>
                  <p className="text-green-400 text-sm">{fmt(p.balance)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      {toast && <Toast message={toast.message} onUndo={onUndo} onDismiss={onDismissToast} />}
    </div>
  )
}
