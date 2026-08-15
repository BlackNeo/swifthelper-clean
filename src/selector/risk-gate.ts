// Risk gate souverain (déterministe, paper-only). Aucune entrée n'est possible
// si une condition de blocage est présente. Le plan d'entrée (SL/TP) est construit
// AVANT toute entrée.

import type { DataQuality, MarketRegime, RiskFlag } from '../sentinel/types'
import { FEE_COVERAGE_MIN, MIN_LIQUIDITY } from './constants'
import type { EngineConfig, EntryPlan, PaperDirection } from './types'

export type RiskGateInput = {
  direction: PaperDirection
  regime: MarketRegime
  dataQuality: DataQuality
  riskFlags: readonly RiskFlag[]
  score: number
  feeCoverage: number
  liquidity: number
  entryPlan: EntryPlan | null
  config: EngineConfig
}

export type RiskGateResult = {
  passed: boolean
  noTradeReasons: string[]
}

export function buildEntryPlan(
  entryPrice: number,
  direction: PaperDirection,
  atr: number,
  config: EngineConfig,
): EntryPlan {
  const risk = config.slAtrMult * atr
  const stopLoss = direction === 'long' ? entryPrice - risk : entryPrice + risk

  let takeProfit: number
  if (config.tpMode === 'fixed-rr') {
    const riskPerUnit = Math.abs(entryPrice - stopLoss)
    takeProfit =
      direction === 'long'
        ? entryPrice + riskPerUnit * config.tpRiskReward
        : entryPrice - riskPerUnit * config.tpRiskReward
  } else {
    const reward = config.tpAtrMult * atr
    takeProfit = direction === 'long' ? entryPrice + reward : entryPrice - reward
  }

  const riskPerUnit = Math.abs(entryPrice - stopLoss)
  const rewardPerUnit = Math.abs(takeProfit - entryPrice)
  const riskRewardRatio = riskPerUnit > 0 ? rewardPerUnit / riskPerUnit : 0
  const hasValidStopLoss =
    Number.isFinite(stopLoss) &&
    riskPerUnit > 0 &&
    (direction === 'long' ? stopLoss < entryPrice : stopLoss > entryPrice)

  return {
    entryPrice,
    stopLoss,
    takeProfit,
    riskPerUnit,
    riskRewardRatio,
    hasValidStopLoss,
    stopMode: 'atr',
    takeMode: config.tpMode,
  }
}

export function evaluateRiskGate(input: RiskGateInput): RiskGateResult {
  const reasons: string[] = []
  const { config } = input

  if (config.killSwitchActive) reasons.push('kill-switch actif')
  if (input.dataQuality !== 'valid') reasons.push('données insuffisantes ou invalides')
  if (input.regime === 'neutral' || input.regime === 'transition' || input.regime === 'unknown') {
    reasons.push('marché ranging, quiet ou contradictoire')
  }
  if (input.riskFlags.includes('contradictory-signal')) reasons.push('signal contradictoire')
  if (input.riskFlags.includes('excessive-volatility')) reasons.push('volatilité excessive')
  if (input.feeCoverage < FEE_COVERAGE_MIN) reasons.push('frais non couverts')
  if (input.liquidity < MIN_LIQUIDITY) reasons.push('liquidité insuffisante')
  if (input.score < config.minScore) reasons.push('score inférieur au seuil')
  if (config.currentDrawdownPct >= config.maxDrawdownPct) reasons.push('drawdown trop important')
  if (config.currentDailyLossPct >= config.maxDailyLossPct) {
    reasons.push('perte journalière dépassée')
  }
  if (input.direction === 'none') reasons.push('aucune direction confirmée')
  if (!input.entryPlan?.hasValidStopLoss) reasons.push('aucun stop-loss valide')

  return { passed: reasons.length === 0, noTradeReasons: reasons }
}
