// Paper trading — types purs (local, déterministe, paper-only).
// Aucun ordre réel, aucun broker, aucun réseau. executionAllowed reste false.

import type { PairStrategy } from '../selector/types'

export const paperStates = [
  'candidate',
  'paper-planned',
  'paper-open',
  'paper-partially-closed',
  'paper-closed',
  'rejected',
  'cancelled',
  'blocked',
  'expired',
] as const
export type PaperState = (typeof paperStates)[number]

export type PaperDirection = 'long' | 'short'

export const paperExitReasons = [
  'stop-loss',
  'take-profit',
  'signal-invalidation',
  'regime-change',
  'partial-close',
  'cooldown',
  'kill-switch',
  'expired',
  'incomplete-plan',
  'risk-blocked',
] as const
export type PaperExitReason = (typeof paperExitReasons)[number]

export type PaperPlan = {
  /** Identifiant déterministe (sans aléa ni horloge). */
  id: string
  symbol: string
  direction: PaperDirection
  strategy: PairStrategy
  state: PaperState
  entryPrice: number
  stopLoss: number
  takeProfit: number
  /** Quantité VIRTUELLE — null tant que le sizing n'est pas validé. */
  quantity: number | null
  /** Levier théorique — null si non validé. */
  leverage: number | null
  riskPct: number | null
  riskAmount: number | null
  reason: string
  executionAllowed: false
}

export type PaperPosition = {
  id: string
  symbol: string
  direction: PaperDirection
  strategy: PairStrategy
  state: PaperState
  entryPrice: number
  /** Prix de remplissage simulé (entryPrice ajusté du slippage théorique). */
  fillPrice: number
  quantity: number
  stopLoss: number
  takeProfit: number
  leverage: number | null
  riskPct: number | null
  riskAmount: number | null
  openedAt: string
  closedAt: string | null
  exitReason: PaperExitReason | null
  fees: { entry: number | null; exit: number | null }
  slippage: { entry: number | null; exit: number | null }
  grossPnl: number | null
  netPnl: number | null
  unrealizedPnl: number | null
  drawdownPct: number | null
  lastMarkPrice: number | null
  executionAllowed: false
}

export type VirtualAccount = {
  initialBalance: number | null
  balance: number | null
  realizedPnl: number
  unrealizedPnl: number
  exposure: number
  totalFees: number
  totalSlippage: number
  peakEquity: number | null
  currentEquity: number | null
  drawdownPct: number | null
  dailyLossPct: number | null
}
