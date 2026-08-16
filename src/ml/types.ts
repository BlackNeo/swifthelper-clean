// Machine Learner contrôlé — contrats de types (Sprint 13, étape 1).
// Module local, déterministe, paper-only. Aucun ordre, broker, live, clé API,
// secret ou donnée personnelle n'est représentable dans ces contrats.

import type { PaperDecisionKind } from '../selector/types'
import type { RiskVerdict } from '../risk/types'
import type { MarketDirection, MarketRegime, MarketSnapshot } from '../sentinel/types'

// Modes autorisés. Le mode live est INTERDIT : absent de ce type par construction.
export const mlModes = ['disabled', 'shadow', 'paper-assisted', 'controlled-review'] as const
export type MlMode = (typeof mlModes)[number]

export const mlDirections = ['long', 'short', 'none'] as const
export type MlDirection = (typeof mlDirections)[number]

export const mlActions = [
  'watch',
  'rank-up',
  'rank-down',
  'paper-candidate',
  'wait',
  'reduce-risk',
  'reject',
  'no-trade',
] as const
export type MlAction = (typeof mlActions)[number]

// Paramètres pending : valeur nulle + statut explicite. Rejetés par défaut.
export const parameterStatuses = ['pending', 'validated'] as const
export type ParameterStatus = (typeof parameterStatuses)[number]

export type ParameterState<T> = {
  value: T | null
  status: ParameterStatus
}

export type PendingParameter = ParameterState<unknown> & { key: string }

// Hiérarchie d'autorité (priorité décroissante : 1 = kill-switch … 8 = ML).
export const authorityLevels = [
  'kill-switch',
  'emergency-brake',
  'risk-engine',
  'veto',
  'sentinel',
  'selector',
  'paper-engine',
  'ml',
] as const
export type AuthorityLevel = (typeof authorityLevels)[number]

export const AUTHORITY_ORDER: readonly AuthorityLevel[] = [...authorityLevels]

export type AuthorityOutcome = {
  highestLevel: AuthorityLevel
  blocked: boolean
  blockedBy: AuthorityLevel | null
  deterministicWins: boolean
  conflict: boolean
  reasons: readonly string[]
  executionAllowed: false
}

// Indicateurs déjà calculés, entièrement locaux. Frais/slippage uniquement
// s'ils sont validés : sinon null (aucune valeur inventée).
export type MlIndicatorFeatures = {
  volume: number | null
  atr: number | null
  adx: number | null
  rsi: number | null
  emaFast: number | null
  emaSlow: number | null
  ichimoku: number | null
  breakout: boolean | null
  liquidity: number | null
  feeRate: number | null
  slippageRate: number | null
}

// Contrat d'entrée : uniquement des données autorisées et locales.
export type MlInput = {
  mode: MlMode
  symbol: string
  snapshot: MarketSnapshot
  regime: MarketRegime
  direction: MarketDirection
  selectorScore: number
  riskVerdict: RiskVerdict
  paperDecision: PaperDecisionKind
  simulatedPnl: number | null
  drawdownPct: number | null
  indicators: MlIndicatorFeatures
  featureVersion: string
  controlledTimestamp: string
}

// Contrat de sortie : informatif uniquement. executionAllowed reste false.
export type MlOutput = {
  mode: MlMode
  prediction: MlDirection
  direction: MlDirection
  probability: number
  confidence: number
  uncertainty: number
  falseBreakoutRisk: number
  regimeContinuationProbability: number
  recommendedAction: MlAction
  featureVersion: string
  modelVersion: string
  controlledTimestamp: string
  reasons: readonly string[]
  warnings: readonly string[]
  authorityOutcome: AuthorityOutcome
  executionAllowed: false
}
