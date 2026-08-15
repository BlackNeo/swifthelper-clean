// Ledger virtuel — calculs purs (aucun impact wallet/provider/exchange réel).

import type { PaperDirection } from './types'

export function computeNotional(price: number, quantity: number): number {
  return price * quantity
}

export function computeGrossPnl(
  direction: PaperDirection,
  entryPrice: number,
  exitPrice: number,
  quantity: number,
): number {
  return direction === 'long'
    ? (exitPrice - entryPrice) * quantity
    : (entryPrice - exitPrice) * quantity
}

export function computeFeeCost(notional: number, feeRate: number | null): number {
  if (feeRate === null || !Number.isFinite(feeRate) || feeRate < 0) return 0
  return notional * feeRate
}

export function computeSlippageCost(notional: number, slippageRate: number | null): number {
  if (slippageRate === null || !Number.isFinite(slippageRate) || slippageRate < 0) return 0
  return notional * slippageRate
}

export function computeNetPnl(grossPnl: number, totalFees: number, totalSlippage: number): number {
  return grossPnl - totalFees - totalSlippage
}

export function computeDrawdownPct(equity: number | null, peakEquity: number | null): number | null {
  if (equity === null || peakEquity === null) return null
  if (!Number.isFinite(equity) || !Number.isFinite(peakEquity) || peakEquity <= 0) return null
  return Math.max(0, (peakEquity - equity) / peakEquity)
}

export function computeDailyLossPct(
  dayStartEquity: number | null,
  currentEquity: number | null,
): number | null {
  if (dayStartEquity === null || currentEquity === null) return null
  if (!Number.isFinite(dayStartEquity) || !Number.isFinite(currentEquity) || dayStartEquity <= 0) return null
  return currentEquity < dayStartEquity ? (dayStartEquity - currentEquity) / dayStartEquity : 0
}

// Interdiction du martingale : la taille ne peut jamais augmenter après une perte.
export function isMartingaleViolation(
  previousSize: number | null,
  previousNetPnl: number | null,
  nextSize: number,
): boolean {
  if (previousSize === null || previousNetPnl === null) return false
  if (!Number.isFinite(previousNetPnl) || !Number.isFinite(nextSize)) return false
  return previousNetPnl < 0 && nextSize > previousSize
}
