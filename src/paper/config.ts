// Configuration paper (déterministe, locale).
// Seules les valeurs confirmées S09/S10 sont codées en dur ; tout le reste est null.

import type { VirtualAccount } from './types'

export type PaperConfig = {
  /** Kill-switch S09 : actif par défaut (bloque tout nouveau plan). */
  killSwitchActive: boolean
  /** Solde initial virtuel — pending (non validé, source absente du dépôt). */
  initialBalance: number | null
  /** Levier théorique — pending (informational, non bloquant). */
  leverage: number | null
  /** Cooldown confirmé S09 (DEFAULT_CONFIG.cooldownCandles = 3). */
  cooldownCandles: number
  /** Drawdown opérationnel confirmé S10 (DRAWDOWN_OPERATIONAL_BRAKE = 0.10). */
  maxDrawdownPct: number
  /** Perte journalière confirmée S09 (DEFAULT_CONFIG.maxDailyLossPct = 0.05). */
  maxDailyLossPct: number
}

export const DEFAULT_PAPER_CONFIG: PaperConfig = {
  killSwitchActive: true,
  initialBalance: null,
  leverage: null,
  cooldownCandles: 3,
  maxDrawdownPct: 0.1,
  maxDailyLossPct: 0.05,
}

/** Paramètres paper bloquants encore pending : tout défaut inventé est interdit. */
export function pendingPaperParameters(config: PaperConfig): string[] {
  const pending: string[] = []
  if (config.initialBalance === null) pending.push('initialBalance')
  return pending
}

export function createVirtualAccount(initialBalance: number | null): VirtualAccount {
  const finiteBalance = initialBalance !== null && Number.isFinite(initialBalance) && initialBalance > 0
    ? initialBalance
    : null
  return {
    initialBalance: finiteBalance,
    balance: finiteBalance,
    realizedPnl: 0,
    unrealizedPnl: 0,
    exposure: 0,
    totalFees: 0,
    totalSlippage: 0,
    peakEquity: finiteBalance,
    currentEquity: finiteBalance,
    drawdownPct: null,
    dailyLossPct: null,
  }
}
