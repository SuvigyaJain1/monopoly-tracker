import { useState } from 'react'
import { fmt } from '../utils/format'

const DENOMS = [1, 5, 10, 20, 50, 100, 500]

interface AmountPickerProps {
  onConfirm: (amount: number) => void
  label?: string
}

export function AmountPicker({ onConfirm, label = 'Enter Amount' }: AmountPickerProps) {
  const [custom, setCustom] = useState('')
  const [selected, setSelected] = useState<number | null>(null)

  const amount = custom !== '' ? parseInt(custom, 10) : selected

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold uppercase tracking-widest text-green-400">{label}</p>
      <div className="grid grid-cols-4 gap-2">
        {DENOMS.map(d => (
          <button
            key={d}
            onClick={() => { setSelected(d); setCustom('') }}
            className={`rounded-2xl py-3 text-base font-bold transition-all ${
              selected === d && custom === ''
                ? 'bg-yellow-400 text-black'
                : 'bg-green-800 text-white'
            }`}
          >
            {fmt(d)}
          </button>
        ))}
        <button
          onClick={() => setSelected(null)}
          className={`rounded-2xl py-3 text-base font-bold transition-all ${
            custom !== '' ? 'bg-yellow-400 text-black' : 'bg-green-800 text-white'
          }`}
        >
          Custom
        </button>
      </div>
      {(selected === null || custom !== '') && (
        <input
          type="number"
          inputMode="numeric"
          placeholder="0"
          value={custom}
          onChange={e => setCustom(e.target.value)}
          className="w-full rounded-2xl bg-green-800 px-4 py-3 text-xl font-bold text-white placeholder-green-600 outline-none focus:ring-2 focus:ring-yellow-400"
        />
      )}
      <button
        disabled={!amount || amount <= 0}
        onClick={() => amount && amount > 0 && onConfirm(amount)}
        className="rounded-2xl bg-yellow-400 py-4 text-xl font-bold text-black disabled:opacity-40"
      >
        Confirm {amount && amount > 0 ? fmt(amount) : ''}
      </button>
    </div>
  )
}
