// Gestion de position (paper-only, déterministe). Couvre SL/TP, break-even,
// trailing stop, sortie partielle/totale, invalidation, changement de régime,
// cooldown et interdiction du martingale.

import type { MarketRegime, OhlcvCandle } from '../sentinel/types'
import type { IndicatorBundle } from './indicators'
import type { EngineConfig, PairStrategy, PaperDirection } from './types'

export type Position = {
  symbol: string
  strategy: PairStrategy
  direction: 'long' | 'short'
  entryPrice: number
  stopLoss: number
  takeProfit: number
  riskPerUnit: number
  size: number
  partialTaken: boolean
  breakeven: boolean
  trailingStop: number | null
  cooldownUntil: number
}

export type PositionAction =
  | 'hold'
  | 'exit-stop-loss'
  | 'exit-take-profit'
  | 'exit-partial'
  | 'exit-invalidation'
  | 'exit-regime-change'
  | 'move-to-breakeven'
  | 'update-trailing'

export type ManagementResult = {
  action: PositionAction
  position: Position
  reasons: string[]
}

function favorableMove(position: Position, close: number): number {
  return position.direction === 'long' ? close - position.entryPrice : position.entryPrice - close
}

function stopHit(position: Position, candle: OhlcvCandle): boolean {
  return position.direction === 'long'
    ? candle.low <= position.stopLoss
    : candle.high >= position.stopLoss
}

function targetHit(position: Position, candle: OhlcvCandle): boolean {
  return position.direction === 'long'
    ? candle.high >= position.takeProfit
    : candle.low <= position.takeProfit
}

function regimeInvalidates(regime: MarketRegime, direction: 'long' | 'short'): boolean {
  if (direction === 'long') return regime !== 'bull'
  return regime !== 'bear'
}

export function managePosition(
  position: Position,
  candle: OhlcvCandle,
  bundle: IndicatorBundle,
  regime: MarketRegime,
  directionNow: PaperDirection,
  config: EngineConfig,
): ManagementResult {
  const next: Position = { ...position }
  const reasons: string[] = []

  // 1. Stop-loss atteint.
  if (stopHit(position, candle)) {
    return {
      action: 'exit-stop-loss',
      position: next,
      reasons: ['Stop-loss atteint.'],
    }
  }

  // 2. Take-profit : sortie partielle puis totale.
  if (targetHit(position, candle)) {
    if (config.partialTakeEnabled && !position.partialTaken) {
      next.partialTaken = true
      next.breakeven = true
      next.stopLoss = position.entryPrice
      return {
        action: 'exit-partial',
        position: next,
        reasons: [
          'Take-profit partiel atteint.',
          'Stop-loss déplacé au break-even.',
        ],
      }
    }
    return {
      action: 'exit-take-profit',
      position: next,
      reasons: ['Take-profit atteint (sortie totale).'],
    }
  }

  // 3. Invalidation du signal (direction désormais opposée ou absente).
  if (directionNow !== position.direction) {
    return {
      action: 'exit-invalidation',
      position: next,
      reasons: ['Signal invalidé : la direction détectée ne correspond plus à la position.'],
    }
  }

  // 4. Changement de régime défavorable.
  if (regimeInvalidates(regime, position.direction)) {
    return {
      action: 'exit-regime-change',
      position: next,
      reasons: [`Changement de régime défavorable (${regime}).`],
    }
  }

  // 5. Break-even puis trailing stop.
  const move = favorableMove(position, candle.close)
  if (!position.breakeven && move >= config.breakEvenTriggerR * position.riskPerUnit) {
    next.breakeven = true
    next.stopLoss = position.entryPrice
    return {
      action: 'move-to-breakeven',
      position: next,
      reasons: ['Mouvement favorable : stop-loss déplacé au break-even.'],
    }
  }

  if (config.trailingEnabled && move >= position.riskPerUnit) {
    const trail = config.trailAtrMult * bundle.atr
    const candidate =
      position.direction === 'long' ? candle.close - trail : candle.close + trail
    const current = position.trailingStop
    const updated =
      position.direction === 'long'
        ? Math.max(candidate, current ?? -Infinity)
        : Math.min(candidate, current ?? Infinity)

    if (updated !== current || next.stopLoss !== updated) {
      next.trailingStop = updated
      next.stopLoss =
        position.direction === 'long'
          ? Math.max(position.stopLoss, updated)
          : Math.min(position.stopLoss, updated)
      return {
        action: 'update-trailing',
        position: next,
        reasons: ['Trailing stop mis à jour.'],
      }
    }
  }

  return { action: 'hold', position: next, reasons: ['Position conservée.'] }
}

export function isInCooldown(position: Position, candleIndex: number): boolean {
  return candleIndex < position.cooldownUntil
}

export function applyCooldown(
  position: Position,
  candleIndex: number,
  config: EngineConfig,
): Position {
  return { ...position, cooldownUntil: candleIndex + config.cooldownCandles }
}

export type SizingResult = {
  size: number
  increasedAfterLoss: boolean
}

// Interdiction du martingale : après une perte, la taille ne peut jamais être
// augmentée pour « récupérer » la perte.
export function nextEntrySize(baseSize: number, lastSize: number, lastWasLoss: boolean): SizingResult {
  const size = lastWasLoss ? Math.min(baseSize, lastSize) : baseSize
  return { size, increasedAfterLoss: lastWasLoss && size > lastSize }
}
