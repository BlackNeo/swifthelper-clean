// Ensemble des paires stratégies/crypto (v1.0.0 — Phase 13).
//
// Dérivé déterministe de `src/lib/strategies.ts` : les 8 actifs sélectionnés
// (machine) × 2 stratégies adaptées = 16 paires stratégies/crypto, avec les KPI
// (risque par trade, lookback, trades parallèles). Aucune donnée réelle :
// chaque entrée est marquée `synthetic: true`. Aucun réseau, aucune horloge,
// aucun aléa. L'activation des données live réelles reste une décision humaine
// explicite (v1.0.0 Phase 10), hors de ce périmètre.

import { assetStrategies } from './strategies'

export const STRATEGY_CRYPTO_PAIRS_COUNT = 16

export type StrategyCryptoPair = {
  asset: string
  strategy: string
  riskPerTradePct: number
  lookbackBars: number
  maxParallelTrades: number
  synthetic: true
}

export const strategyCryptoPairs: readonly StrategyCryptoPair[] = assetStrategies.map((entry) => ({
  asset: entry.asset,
  strategy: entry.strategy,
  riskPerTradePct: entry.kpi.riskPerTradePct,
  lookbackBars: entry.kpi.lookbackBars,
  maxParallelTrades: entry.kpi.maxParallelTrades,
  synthetic: true,
}))

export function getStrategyCryptoPairs(): readonly StrategyCryptoPair[] {
  return strategyCryptoPairs
}

export function getStrategyCryptoPairsForAsset(asset: string): readonly StrategyCryptoPair[] {
  return strategyCryptoPairs.filter((entry) => entry.asset === asset)
}

// Bornes du périmètre : 16 paires (8 actifs × 2 stratégies), deux stratégies
// par actif, toutes marquées synthétiques.
export function strategyCryptoPairsAreValid(): boolean {
  const assets = new Set(strategyCryptoPairs.map((entry) => entry.asset))
  if (assets.size !== 8 || strategyCryptoPairs.length !== STRATEGY_CRYPTO_PAIRS_COUNT) return false
  for (const asset of assets) {
    if (getStrategyCryptoPairsForAsset(asset).length !== 2) return false
  }
  return strategyCryptoPairs.every((entry) => entry.synthetic)
}
