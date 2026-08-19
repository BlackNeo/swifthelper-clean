// Vue « temps réel » de la machine — contrat pur, déterministe, sans réseau.
//
// Le « temps réel » est une vue calculée à la demande à partir de l'état du
// moteur et des stratégies configurées : aucun timer, aucun abonnement,
// aucune exécution. En v1.0.0 la machine est désactivée (executionAllowed:
// false) : la vue authentifiée montre le contrat (zéro trade, zéro PnL), la
// démo publique fournit des fixtures synthétiques explicitement marquées.

import { MACHINE_MAX_ORDERS, MACHINE_SELECTED_PAIRS, machinePairs } from './machine'
import { createEngineState, type EngineMode } from './modes'
import {
  assetStrategies,
  getStrategiesForAsset,
  selectAssetsByMomentum,
  type AssetStrategy,
} from './strategies'
import { requireRole, type UserRole } from './users'

export type RealtimeAccessLevel = 'minimal' | 'limited' | 'partial' | 'full'

// Niveaux d'accès à la vue temps réel :
//   viewer        → minimal   (mode, actifs, garde-fous, performance masquée)
//   trader        → limited   (+ performance globale réelle)
//   pro/admin/super_admin → partial (+ stratégies, trades, performance par actif)
//   god_mode      → full      (+ performance par stratégie, détail complet)
export function realtimeAccessLevel(role: UserRole): RealtimeAccessLevel {
  if (role === 'god_mode') return 'full'
  if (role === 'admin' || role === 'super_admin' || role === 'pro') return 'partial'
  if (role === 'trader') return 'limited'
  return 'minimal'
}

export type TradeStatus = 'open' | 'closed' | 'pending'

export type RealtimeTrade = {
  id: string
  asset: string
  strategy: string
  status: TradeStatus
  // Fixture de démonstration uniquement — jamais un ordre réel.
  synthetic: boolean
}

export type RealtimePerformance = {
  pnl: number
  drawdownPct: number
  winRatePct: number | null
  tradesCount: number
  // `masked` : la valeur est affichée masquée (rôle insuffisant).
  masked: boolean
  synthetic: boolean
}

export type RealtimeSnapshot = {
  level: RealtimeAccessLevel
  mode: EngineMode
  fullControlActive: boolean
  // Garde-fous permanents, invariants quel que soit le mode.
  executionAllowed: false
  killSwitchActive: true
  riskVetoSovereign: true
  maxAssets: number
  selectedAssets: readonly string[]
  strategiesByAsset: readonly AssetStrategy[]
  maxParallelTrades: number
  activeTrades: readonly RealtimeTrade[]
  performance: RealtimePerformance
  // 'contract' : aucune donnée réelle (machine désactivée) ; 'demo' :
  // fixtures synthétiques marquées (DEMO-ALPHA/SYN).
  dataKind: 'contract' | 'demo'
  source: string
}

export type RealtimeInput = {
  role: UserRole
  mode?: EngineMode
  // Classement fourni par le Selector (ordre de préférence). En v1.0.0,
  // l'ordre canonique des paires synthétiques est utilisé par défaut.
  rankedAssets?: readonly string[]
  activeTrades?: readonly RealtimeTrade[]
  performance?: RealtimePerformance
  dataKind?: 'contract' | 'demo'
  source?: string
}

// Les trades en cours sont plafonnés au maximum global de la machine (3).
export function limitActiveTrades(
  trades: readonly RealtimeTrade[],
  max: number = MACHINE_MAX_ORDERS,
): readonly RealtimeTrade[] {
  return trades.slice(0, max)
}

function showStrategyDetail(level: RealtimeAccessLevel): boolean {
  return level === 'partial' || level === 'full'
}

function showTradeDetail(level: RealtimeAccessLevel): boolean {
  return level === 'partial' || level === 'full'
}

function showGlobalPerformance(level: RealtimeAccessLevel): boolean {
  return level === 'limited' || level === 'partial' || level === 'full'
}

export function createRealtimeSnapshot(input: RealtimeInput): RealtimeSnapshot {
  const level = realtimeAccessLevel(input.role)
  const state = createEngineState(input.mode ?? 'advice')
  const ranked = input.rankedAssets ?? machinePairs
  const selectedAssets = selectAssetsByMomentum(ranked, MACHINE_SELECTED_PAIRS)
  const maxTrades = MACHINE_MAX_ORDERS

  const strategiesByAsset = showStrategyDetail(level)
    ? assetStrategies.filter((entry) => selectedAssets.includes(entry.asset))
    : []

  const allTrades = limitActiveTrades(input.activeTrades ?? [])
  const activeTrades = showTradeDetail(level) ? allTrades : []

  const basePerformance: RealtimePerformance = {
    pnl: 0,
    drawdownPct: 0,
    winRatePct: null,
    tradesCount: 0,
    masked: false,
    synthetic: input.dataKind === 'demo',
  }

  const performance: RealtimePerformance = showGlobalPerformance(level)
    ? { ...(input.performance ?? basePerformance), masked: false }
    : { ...basePerformance, masked: true }

  return {
    level,
    mode: state.mode,
    fullControlActive: state.fullControlActive,
    executionAllowed: false,
    killSwitchActive: true,
    riskVetoSovereign: true,
    maxAssets: MACHINE_SELECTED_PAIRS,
    selectedAssets,
    strategiesByAsset,
    maxParallelTrades: maxTrades,
    activeTrades,
    performance,
    dataKind: input.dataKind ?? 'contract',
    source: input.source ?? (input.dataKind === 'demo' ? 'DEMO-ALPHA/SYN' : 'contract-local'),
  }
}

// ---------------------------------------------------------------------------
// Fixtures de démonstration (publiques, marquées, sans aucune valeur réelle).
// ---------------------------------------------------------------------------

const demoActiveTrades: readonly RealtimeTrade[] = [
  { id: 'DEMO-T1', asset: 'BTC/USDT', strategy: 'trend-following', status: 'open', synthetic: true },
  { id: 'DEMO-T2', asset: 'ETH/USDT', strategy: 'breakout', status: 'pending', synthetic: true },
  { id: 'DEMO-T3', asset: 'SOL/USDT', strategy: 'momentum', status: 'closed', synthetic: true },
]

const demoPerformance: RealtimePerformance = {
  pnl: 142.5,
  drawdownPct: 2.1,
  winRatePct: 58.3,
  tradesCount: 12,
  masked: false,
  synthetic: true,
}

export function createDemoRealtimeSnapshot(
  role: UserRole = 'viewer',
  mode: EngineMode = 'advice',
): RealtimeSnapshot {
  return createRealtimeSnapshot({
    role,
    mode,
    activeTrades: demoActiveTrades,
    performance: demoPerformance,
    dataKind: 'demo',
    source: 'DEMO-ALPHA/SYN',
  })
}

// Aide pour les panneaux : stratégies d'un actif (réutilise la config).
export function strategiesForAsset(asset: string): readonly AssetStrategy[] {
  return getStrategiesForAsset(asset)
}
