import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'

export function useGame() {
  return useLiveQuery(() => db.game.get(1))
}

export function usePlayers() {
  return useLiveQuery(() => db.players.toArray(), [], [])
}

export function useTransactions() {
  return useLiveQuery(
    () => db.transactions.orderBy('timestamp').reverse().toArray(),
    [],
    []
  )
}
