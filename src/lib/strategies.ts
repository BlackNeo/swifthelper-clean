// Stratégies par actif + KPI — pur et déterministe, sans réseau ni aléa.
//
// Chaque actif supporte DEUX stratégies adaptées, chacune avec ses KPI
// (risque par trade, fenêtre de lookback, trades parallèles). Les actifs sont
// les 8 paires synthétiques de `src/lib/machine.ts`.

import { MACHINE_MAX_ORDERS, MACHINE_SELECTED_PAIRS, machinePairs } from './machine'

export const strategyIds = ['trend-following', 'mean-reversion', 'breakout', 'momentum'] as const
export type StrategyId = (typeof strategyIds)[number]

export type AssetKpi = {
  riskPerTradePct: number
  lookbackBars: number
  maxParallelTrades: number
}

export type AssetStrategy = {
  asset: string
  strategy: StrategyId
  kpi: AssetKpi
}

export const assetStrategies: readonly AssetStrategy[] = [
  { asset: 'BTC/USDT', strategy: 'trend-following', kpi: { riskPerTradePct: 1.5, lookbackBars: 120, maxParallelTrades: 2 } },
  { asset: 'BTC/USDT', strategy: 'mean-reversion', kpi: { riskPerTradePct: 1, lookbackBars: 60, maxParallelTrades: 1 } },
  { asset: 'ETH/USDT', strategy: 'breakout', kpi: { riskPerTradePct: 1.5, lookbackBars: 90, maxParallelTrades: 2 } },
  { asset: 'ETH/USDT', strategy: 'momentum', kpi: { riskPerTradePct: 1.25, lookbackBars: 30, maxParallelTrades: 1 } },
  { asset: 'SOL/USDT', strategy: 'momentum', kpi: { riskPerTradePct: 1.25, lookbackBars: 30, maxParallelTrades: 1 } },
  { asset: 'SOL/USDT', strategy: 'trend-following', kpi: { riskPerTradePct: 1.5, lookbackBars: 120, maxParallelTrades: 2 } },
  { asset: 'BNB/USDT', strategy: 'mean-reversion', kpi: { riskPerTradePct: 1, lookbackBars: 60, maxParallelTrades: 1 } },
  { asset: 'BNB/USDT', strategy: 'breakout', kpi: { riskPerTradePct: 1.25, lookbackBars: 90, maxParallelTrades: 2 } },
  { asset: 'XRP/USDT', strategy: 'trend-following', kpi: { riskPerTradePct: 1, lookbackBars: 120, maxParallelTrades: 1 } },
  { asset: 'XRP/USDT', strategy: 'momentum', kpi: { riskPerTradePct: 1.25, lookbackBars: 30, maxParallelTrades: 2 } },
  { asset: 'ADA/USDT', strategy: 'breakout', kpi: { riskPerTradePct: 1.5, lookbackBars: 90, maxParallelTrades: 2 } },
  { asset: 'ADA/USDT', strategy: 'mean-reversion', kpi: { riskPerTradePct: 1, lookbackBars: 60, maxParallelTrades: 1 } },
  { asset: 'DOGE/USDT', strategy: 'momentum', kpi: { riskPerTradePct: 1.25, lookbackBars: 30, maxParallelTrades: 2 } },
  { asset: 'DOGE/USDT', strategy: 'breakout', kpi: { riskPerTradePct: 1.5, lookbackBars: 90, maxParallelTrades: 1 } },
  { asset: 'AVAX/USDT', strategy: 'mean-reversion', kpi: { riskPerTradePct: 1, lookbackBars: 60, maxParallelTrades: 1 } },
  { asset: 'AVAX/USDT', strategy: 'trend-following', kpi: { riskPerTradePct: 1.5, lookbackBars: 120, maxParallelTrades: 2 } },
]

export function getAssets(): readonly string[] {
  return machinePairs
}

export function getStrategiesForAsset(asset: string): readonly AssetStrategy[] {
  return assetStrategies.filter((entry) => entry.asset === asset)
}

// Sélection des actifs : entre 1 et 8, classés par momentum (le classement
// est fourni par le Selector ; cette fonction borne uniquement le nombre
// retenu). Le momentum est un ordre de préférence fourni par l'appelant.
export function selectAssetsByMomentum(rankedAssets: readonly string[], count: number): string[] {
  const safeCount = Math.min(Math.max(count, 1), MACHINE_SELECTED_PAIRS)
  return rankedAssets.slice(0, safeCount)
}

// Trades en parallèle : 3 maximum (plafond global de la machine).
export function canLaunchParallelTrade(
  activeTrades: number,
  maxTrades: number = MACHINE_MAX_ORDERS,
): boolean {
  return activeTrades >= 0 && activeTrades < maxTrades
}
