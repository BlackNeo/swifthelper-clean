// Mode démo — données mocks pour la démo publique (/demo).
//
// Fixtures synthétiques, déterministes et explicitement marquées
// (source : DEMO-ALPHA/SYN, `synthetic: true`) : aucune valeur ne représente
// un solde, un résultat ou un ordre réel. Aucune horloge, aucun aléa, aucun
// réseau, aucune URL absolue, aucun cœur de stratégie exposé.

export const demoModes = ['inactive', 'advice', 'full_control'] as const
export type DemoMode = (typeof demoModes)[number]

export type DemoAsset = {
  symbol: string
  rank: number // classement momentum du Selector (1 à 8)
  momentum: 'élevé' | 'moyen' | 'suivi'
}

export type DemoKpi = {
  riskPerTradePct: number
  lookbackBars: number
  maxParallelTrades: number
}

export type DemoStrategy = {
  asset: string
  strategy: string
  kpi: DemoKpi
}

export type DemoTradeStatus = 'open' | 'closed' | 'pending'

export type DemoTrade = {
  id: string
  asset: string
  strategy: string
  status: DemoTradeStatus
  pnl: number
}

export type DemoPerformance = {
  pnl: number
  drawdownPct: number
  winRatePct: number
  tradesCount: number
  closedBySl: number // fermés automatiquement par Stop-Loss
  closedByTp: number // fermés automatiquement par Take-Profit
}

export type DemoSnapshot = {
  source: 'DEMO-ALPHA/SYN'
  synthetic: true
  mode: DemoMode
  fullControlActive: boolean
  // Garde-fous permanents, identiques à la vue authentifiée.
  executionAllowed: false
  killSwitchActive: true
  riskVetoSovereign: true
  maxAssets: 8
  assets: readonly DemoAsset[]
  strategies: readonly DemoStrategy[]
  maxParallelTrades: 3
  trades: readonly DemoTrade[]
  performance: DemoPerformance
}

export const demoAssets: readonly DemoAsset[] = [
  { symbol: 'BTC/USDT', rank: 1, momentum: 'élevé' },
  { symbol: 'ETH/USDT', rank: 2, momentum: 'élevé' },
  { symbol: 'SOL/USDT', rank: 3, momentum: 'élevé' },
  { symbol: 'BNB/USDT', rank: 4, momentum: 'moyen' },
  { symbol: 'XRP/USDT', rank: 5, momentum: 'moyen' },
  { symbol: 'ADA/USDT', rank: 6, momentum: 'moyen' },
  { symbol: 'DOGE/USDT', rank: 7, momentum: 'suivi' },
  { symbol: 'AVAX/USDT', rank: 8, momentum: 'suivi' },
]

// Deux stratégies adaptées par actif, avec leurs KPI (config de sélection de
// paires publique — aucun détail interne du moteur).
export const demoStrategies: readonly DemoStrategy[] = [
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

// Trades en cours (3 maximum, états ouverts/fermés/en attente).
export const demoTrades: readonly DemoTrade[] = [
  { id: 'DEMO-T1', asset: 'BTC/USDT', strategy: 'trend-following', status: 'open', pnl: 24.5 },
  { id: 'DEMO-T2', asset: 'ETH/USDT', strategy: 'breakout', status: 'pending', pnl: 0 },
  { id: 'DEMO-T3', asset: 'SOL/USDT', strategy: 'momentum', status: 'closed', pnl: 12.1 },
]

export const demoPerformance: DemoPerformance = {
  pnl: 142.5,
  drawdownPct: 2.1,
  winRatePct: 58.3,
  tradesCount: 12,
  closedBySl: 2,
  closedByTp: 5,
}

export function createDemoSnapshot(mode: DemoMode = 'advice'): DemoSnapshot {
  return {
    source: 'DEMO-ALPHA/SYN',
    synthetic: true,
    mode,
    fullControlActive: mode === 'full_control',
    executionAllowed: false,
    killSwitchActive: true,
    riskVetoSovereign: true,
    maxAssets: 8,
    assets: demoAssets,
    strategies: demoStrategies,
    maxParallelTrades: 3,
    trades: demoTrades,
    performance: demoPerformance,
  }
}
