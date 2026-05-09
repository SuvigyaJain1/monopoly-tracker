interface NFCOverlayProps {
  label: string
  error?: string | null
  onCancel: () => void
}

export function NFCOverlay({ label, error, onCancel }: NFCOverlayProps) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/80 p-6">
      <div className="flex flex-col items-center gap-6 rounded-3xl bg-green-900 p-8 text-center shadow-2xl">
        {error ? (
          <>
            <span className="text-5xl">❌</span>
            <p className="text-lg font-semibold text-red-300">{error}</p>
          </>
        ) : (
          <>
            <div className="relative flex h-24 w-24 items-center justify-center">
              <div className="absolute h-24 w-24 animate-ping rounded-full bg-green-500 opacity-30" />
              <span className="relative text-5xl">📡</span>
            </div>
            <p className="text-xl font-bold text-white">{label}</p>
            <p className="text-sm text-green-300">Hold the NFC tag close to the back of the phone</p>
          </>
        )}
        <button
          onClick={onCancel}
          className="mt-2 rounded-2xl bg-white/10 px-8 py-3 text-base font-semibold text-white"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
