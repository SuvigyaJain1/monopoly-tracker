import Dexie, { type Table } from 'dexie'

export interface Player {
  id: string
  name: string
  avatar: string
  balance: number
  nfcTagId: string | null
}

export type TxType = 'bank→player' | 'player→bank' | 'player→player'

export interface Transaction {
  id: string
  timestamp: Date
  type: TxType
  fromId: string // uuid or 'bank'
  toId: string   // uuid or 'bank'
  amount: number
  note?: string
}

export interface Game {
  id: 1
  startedAt: Date
  startingBalance: number
  status: 'active' | 'ended'
}

class MonopolyDB extends Dexie {
  players!: Table<Player, string>
  transactions!: Table<Transaction, string>
  game!: Table<Game, number>

  constructor() {
    super('MonopolyTracker')
    this.version(1).stores({
      players: 'id, nfcTagId',
      transactions: 'id, timestamp, fromId, toId',
      game: 'id',
    })
  }
}

export const db = new MonopolyDB()
