// Moteur de sélection dynamique des opportunités (paper-only, déterministe).
// Aucune exécution réelle : executionAllowed est toujours false.

import type { MarketRegime, MarketSnapshot } from '../sentinel/types'

export type PairStrategy = 'trend-follow'

export const paperDirections = ['long', 'short', 'none'] as const
export type PaperDirection = (typeof paperDirections)[number]

export const paperDecisions = ['paper-long', 'paper-short', 'no-trade'] as const
export type PaperDecisionKind = (typeof paperDecisions)[number]

export const decisionStates = ['active', 'watch', 'frozen'] as const
export type DecisionState = (typeof decisionStates)[number]

// Élément surveillé : un couple paire + snapshot OHLCV, avec des métadonnées
// de liquidité (0..1) et de frais (fraction, ex. 0.001 = 0.1%).
export type UniverseItem = {
  symbol: string
  snapshot: MarketSnapshot
  liquidity: number
  feeRate: number
}

export type ScoreBreakdown = {
  trendQuality: number
  volatilityFit: number
  volumeHealth: number
  feeCoverage: number
  liquidity: number
  regimeAlignment: number
  total: number
}

export type EntryPlan = {
  entryPrice: number
  stopLoss: number
  takeProfit: number
  riskPerUnit: number
  riskRewardRatio: number
  hasValidStopLoss: boolean
  stopMode: 'atr'
  takeMode: 'atr' | 'fixed-rr'
}

export type PaperDecision = {
  symbol: string
  strategy: PairStrategy
  decision: PaperDecisionKind
  direction: PaperDirection
  regime: MarketRegime
  score: number
  scoreBreakdown: ScoreBreakdown
  entryPlan: EntryPlan | null
  riskPct: number | null
  reasons: readonly string[]
  rejectionReasons: readonly string[]
  state: DecisionState
  executionAllowed: false
}

// Interface future pour un learner : probabilité et confiance fournies à titre
// informatif uniquement. Le learner ne peut JAMAIS contourner le risk gate.
export type LearnerSignal = {
  probability: number | null
  confidence: number | null
}

export type EngineConfig = {
  minScore: number
  minActive: number
  maxActive: number
  hardMaxActive: number
  killSwitchActive: boolean
  maxDrawdownPct: number
  maxDailyLossPct: number
  currentDrawdownPct: number
  currentDailyLossPct: number
  slAtrMult: number
  tpMode: 'atr' | 'fixed-rr'
  tpAtrMult: number
  tpRiskReward: number
  breakEvenTriggerR: number
  trailingEnabled: boolean
  trailAtrMult: number
  partialTakeEnabled: boolean
  partialTakeFraction: number
  cooldownCandles: number
}

export type EngineSummary = {
  scanned: number
  selected: number
  watch: number
  frozen: number
  killSwitchActive: boolean
}

export type EngineReport = {
  decisions: readonly PaperDecision[]
  selected: readonly PaperDecision[]
  watch: readonly PaperDecision[]
  frozen: readonly PaperDecision[]
  summary: EngineSummary
}
