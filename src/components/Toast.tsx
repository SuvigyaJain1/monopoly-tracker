import { useEffect, useState } from 'react'

interface ToastProps {
  message: string
  onUndo?: () => void
  onDismiss: () => void
  duration?: number
}

export function Toast({ message, onUndo, onDismiss, duration = 10000 }: ToastProps) {
  const [timeLeft, setTimeLeft] = useState(duration / 1000)

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(interval); onDismiss(); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [onDismiss, duration])

  return (
    <div className="fixed bottom-6 left-4 right-4 z-50 flex items-center gap-3 rounded-2xl bg-emerald-800 px-4 py-3 shadow-xl">
      <span className="flex-1 text-sm text-white">{message}</span>
      {onUndo && (
        <button
          onClick={onUndo}
          className="rounded-xl bg-yellow-400 px-3 py-1.5 text-sm font-bold text-black"
        >
          Undo ({timeLeft}s)
        </button>
      )}
    </div>
  )
}
