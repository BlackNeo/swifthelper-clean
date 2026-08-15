// Sortie simulée (pure) : SL/TP avec priorité documentée SL avant TP lorsqu'une
// même bougie touche les deux, puis invalidation de signal et changement de régime.

import type { OhlcvCandle } from '../sentinel/types'
import type { PaperExitReason, PaperPosition } from './types'

export type ExitContext = {
  signalInvalidated: boolean
  regimeChanged: boolean
}

export type ExitDecision = {
  shouldExit: boolean
  exitReason: PaperExitReason | null
  exitPrice: number | null
  priority: 'sl' | 'tp' | 'signal' | 'regime' | null
}

export function simulateExit(
  position: PaperPosition,
  candle: OhlcvCandle,
  context: ExitContext,
): ExitDecision {
  if (position.state !== 'paper-open' && position.state !== 'paper-partially-closed') {
    return { shouldExit: false, exitReason: null, exitPrice: null, priority: null }
  }

  const isLong = position.direction === 'long'
  const touchedSl = isLong ? candle.low <= position.stopLoss : candle.high >= position.stopLoss
  const touchedTp = isLong ? candle.high >= position.takeProfit : candle.low <= position.takeProfit

  // Priorité documentée : SL avant TP si la même bougie touche les deux.
  if (touchedSl) {
    return { shouldExit: true, exitReason: 'stop-loss', exitPrice: position.stopLoss, priority: 'sl' }
  }
  if (touchedTp) {
    return { shouldExit: true, exitReason: 'take-profit', exitPrice: position.takeProfit, priority: 'tp' }
  }
  if (context.signalInvalidated) {
    return { shouldExit: true, exitReason: 'signal-invalidation', exitPrice: candle.close, priority: 'signal' }
  }
  if (context.regimeChanged) {
    return { shouldExit: true, exitReason: 'regime-change', exitPrice: candle.close, priority: 'regime' }
  }

  return { shouldExit: false, exitReason: null, exitPrice: null, priority: null }
}
