import { useState, useCallback } from 'react'
import { readNFCTag, writeNFCTag, isNFCSupported } from '../utils/nfc'

type NFCState = 'idle' | 'scanning' | 'writing' | 'done' | 'error'

export function useNFCRead(onSuccess: (tagId: string) => void) {
  const [state, setState] = useState<NFCState>('idle')
  const [error, setError] = useState<string | null>(null)

  const scan = useCallback(async () => {
    setState('scanning')
    setError(null)
    try {
      const id = await readNFCTag()
      setState('done')
      onSuccess(id)
    } catch (e: any) {
      setState('error')
      setError(e.message ?? 'NFC error')
    }
  }, [onSuccess])

  const reset = useCallback(() => {
    setState('idle')
    setError(null)
  }, [])

  return { state, error, scan, reset, supported: isNFCSupported() }
}

export function useNFCWrite() {
  const [state, setState] = useState<NFCState>('idle')
  const [error, setError] = useState<string | null>(null)

  const write = useCallback(async (playerId: string) => {
    setState('writing')
    setError(null)
    try {
      await writeNFCTag(playerId)
      setState('done')
    } catch (e: any) {
      setState('error')
      setError(e.message ?? 'NFC write error')
    }
  }, [])

  const reset = useCallback(() => {
    setState('idle')
    setError(null)
  }, [])

  return { state, error, write, reset, supported: isNFCSupported() }
}
