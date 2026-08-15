// Risk Engine — types du registre de configuration (déterministe, local, paper-ready).
//
// Deux niveaux de paramètres uniquement :
//   - 'confirmed' : valeur/règle prouvée par le code S09 (hardcodée, non nullable).
//   - 'pending'   : valeur non validée → value: null, avec source + reason explicites.
//
// Aucune valeur n'est inventée : un paramètre obligatoire encore pending produit
// no-trade. executionAllowed reste le littéral false partout.

export type RiskParameterStatus = 'confirmed' | 'pending'

export type RiskParameterUnit =
  | 'fraction' // 0..1 (ex. 0.10 = 10 %)
  | 'boolean'
  | 'candles'
  | 'r-multiple' // multiple de R (break-even)
  | 'atr-multiple' // multiple d'ATR (trailing)
  | 'duration' // fenêtre temporelle (ex. 24 h)
  | 'tier-table' // table levier par tier
  | 'literal' // littéral invariant (executionAllowed: false)

export type RiskParameterBounds = {
  min: number | null
  max: number | null
}

type RiskParameterBase = {
  /** Identifiant unique du paramètre. */
  id: string
  /** Type sémantique / TypeScript du paramètre. */
  type: string
  /** Unité de mesure. */
  unit: RiskParameterUnit
  /** Origine documentaire de la valeur ou de son statut. */
  source: string
  /** Bornes connues ; null si aucune borne confirmée. */
  knownBounds: RiskParameterBounds | null
  /** Comportement du Risk Engine si le paramètre est absent. */
  behaviorIfAbsent: string
  /** Effet du paramètre sur le Risk Engine. */
  riskEngineEffect: string
  /** true si la présence d'une valeur validée est obligatoire pour une décision. */
  required: boolean
}

export type ConfirmedRiskParameter = RiskParameterBase & {
  status: 'confirmed'
  value: number | boolean
}

export type PendingRiskParameter = RiskParameterBase & {
  status: 'pending'
  value: null
  /** Raison du statut pending (source absente ou valeur non confirmée). */
  reason: string
}

export type RiskParameter = ConfirmedRiskParameter | PendingRiskParameter

export function isConfirmedParameter(p: RiskParameter): p is ConfirmedRiskParameter {
  return p.status === 'confirmed'
}

export function isPendingParameter(p: RiskParameter): p is PendingRiskParameter {
  return p.status === 'pending'
}
