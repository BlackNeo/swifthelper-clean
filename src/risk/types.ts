// Risk Engine — types et contrats (déterministe, local, paper-ready).
// Aucun broker, aucun ordre, aucun réseau, aucun scheduler, aucun ML actif.
// executionAllowed reste le littéral false partout.

import type { MarketRegime } from '../sentinel/types'
import type { EntryPlan, PaperDirection, PairStrategy } from '../selector/types'

export const riskVerdicts = ['paper-ok', 'no-trade'] as const
export type RiskVerdict = (typeof riskVerdicts)[number]

export const killSwitchStates = ['active', 'released'] as const
export type KillSwitchState = (typeof killSwitchStates)[number]

export const emergencyBrakeStates = ['released', 'armed', 'tripped'] as const
export type EmergencyBrakeState = (typeof emergencyBrakeStates)[number]

// Codes de veto. Un seul veto suffit à produire no-trade.
export const vetoCodes = [
  'kill-switch-active',
  'emergency-brake-tripped',
  'daily-loss-limit',
  'daily-loss-not-validated',
  'drawdown-limit',
  'drawdown-missing',
  'drawdown-not-validated',
  'no-stop-loss',
  'invalid-entry-plan',
  'tp-incoherent',
  'risk-per-trade-not-validated',
  'sizing-not-computable',
  'leverage-not-validated',
  'leverage-tier-undefined',
  'fees-not-validated',
  'slippage-not-validated',
  'cooldown-active',
] as const
export type VetoCode = (typeof vetoCodes)[number]

// Levier par tier : table injectée. Non validée tant qu'aucune valeur n'est confirmée.
export type LeverageTier = {
  tier: number
  maxLeverage: number
}

// Position sizing proposé (paper uniquement, jamais exécuté).
export type SizingProposal = {
  size: number
  riskPct: number       // risque par trade, fraction de l'équité
  riskAmount: number    // montant absolu risqué
  leverage: number
}

// Frais et slippage : estimation théorique, jamais un coût d'exécution réel.
export type CostEstimate = {
  feeCost: number
  slippageCost: number
  totalCost: number
}

// État de compte paper (entrée du Risk Engine).
export type RiskAccountState = {
  equity: number
  currentDrawdownPct: number | null
  currentDailyLossPct: number | null
  emergencyBrake: EmergencyBrakeState
  candleIndex: number
  cooldownUntil: number | null
}

// Contexte de marché par paire (lecture seule).
export type RiskMarketContext = {
  feeRate: number | null
}

// Configuration injectée du Risk Engine.
// Les valeurs « à valider » sont null : toute valeur pending produit no-trade.
export type RiskConfig = {
  maxDrawdownPct: number
  maxDailyLossPct: number
  killSwitchActive: boolean
  maxRiskPerTradePct: number | null
  leverageTiers: readonly LeverageTier[] | null
  slippageRate: number | null
  emergencyBrakeTriggerPct: number | null
}

// Résultat unitaire d'une vérification de garde-fou.
export type VetoCheck = {
  passed: boolean
  veto: VetoCode | null
  reason: string
}

// Garde-fou assemblé (explicable).
export type GuardrailCheck = {
  id: string
  label: string
  passed: boolean
  reason: string
  veto: VetoCode | null
}

export type RiskDecision = {
  symbol: string
  direction: PaperDirection
  strategy: PairStrategy
  regime: MarketRegime
  score: number
  sizing: SizingProposal | null
  costs: CostEstimate | null
  entryPlan: EntryPlan | null
  vetoes: readonly VetoCode[]
  vetoReasons: readonly string[]
  guardrails: readonly GuardrailCheck[]
  killSwitch: KillSwitchState
  emergencyBrake: EmergencyBrakeState
  verdict: RiskVerdict
  executionAllowed: false
}
