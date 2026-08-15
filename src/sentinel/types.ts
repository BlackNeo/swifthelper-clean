// Swift Sentinel — types de fondation (observe-only).
// Module strictement local et déterministe : aucun réseau, aucun ordre,
// aucun broker, aucun scheduler. Tout résultat porte executionAllowed === false.

export const snapshotSources = ['demo', 'fixture', 'manual-test'] as const
export type SnapshotSource = (typeof snapshotSources)[number]

export type OhlcvCandle = {
  timestamp: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export type MarketSnapshot = {
  id: string
  symbol: string
  source: SnapshotSource
  capturedAt: string
  timeframe: string
  candles: readonly OhlcvCandle[]
}

export const marketRegimes = ['bull', 'bear', 'neutral', 'transition', 'unknown'] as const
export type MarketRegime = (typeof marketRegimes)[number]

export const marketDirections = ['long', 'short', 'none'] as const
export type MarketDirection = (typeof marketDirections)[number]

export const opportunityLevels = ['watch', 'candidate', 'none'] as const
export type OpportunityLevel = (typeof opportunityLevels)[number]

export const dataQualities = ['valid', 'incomplete', 'invalid'] as const
export type DataQuality = (typeof dataQualities)[number]

export const riskFlagCodes = [
  'insufficient-data',
  'non-finite-value',
  'invalid-candle',
  'gap-in-series',
  'contradictory-signal',
  'excessive-volatility',
  'low-volume',
] as const
export type RiskFlag = (typeof riskFlagCodes)[number]

export type RegimeAssessment = {
  regime: MarketRegime
  direction: MarketDirection
  dataQuality: DataQuality
  confidence: number
  reasons: readonly string[]
  riskFlags: readonly RiskFlag[]
}

export type MarketAnalysis = {
  snapshotId: string
  symbol: string
  source: SnapshotSource
  regime: MarketRegime
  direction: MarketDirection
  opportunity: OpportunityLevel
  confidence: number
  dataQuality: DataQuality
  reasons: readonly string[]
  riskFlags: readonly RiskFlag[]
  executionAllowed: false
}
