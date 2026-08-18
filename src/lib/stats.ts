// Statistiques de la machine — contrat pur, déterministe, sans réseau.
//
// Rapport filtré par rôle (même échelle que la vue temps réel) : viewer voit
// une performance masquée, trader la performance globale, pro ajoute la
// performance par actif et l'historique, admin/super_admin/god_mode ajoutent
// la performance par stratégie et l'export. L'export est un contrat : le CSV
// est généré en mémoire, aucun téléchargement, aucune URL, aucun réseau.

import { requireRole, type UserRole } from './users'
import { realtimeAccessLevel, type RealtimeAccessLevel } from './realtime'

export const STATS_HISTORY_LIMIT = 10

export type AssetStat = {
  asset: string
  pnl: number
  tradesCount: number
  winRatePct: number | null
  synthetic: boolean
}

export type StrategyStat = {
  strategy: string
  pnl: number
  tradesCount: number
  winRatePct: number | null
  synthetic: boolean
}

export type HistoryTrade = {
  id: string
  asset: string
  strategy: string
  side: 'long' | 'short'
  pnl: number
  status: 'open' | 'closed' | 'pending'
  synthetic: boolean
}

export type StatsGlobal = {
  pnl: number
  drawdownPct: number
  winRatePct: number | null
  tradesCount: number
  masked: boolean
  synthetic: boolean
}

export type StatsReport = {
  level: RealtimeAccessLevel
  global: StatsGlobal
  byAsset: readonly AssetStat[]
  byStrategy: readonly StrategyStat[]
  history: readonly HistoryTrade[]
  historyLimit: number
  exportAvailable: boolean
  exportFormat: 'csv'
  dataKind: 'contract' | 'demo'
}

export type StatsInput = {
  role: UserRole
  global?: StatsGlobal
  byAsset?: readonly AssetStat[]
  byStrategy?: readonly StrategyStat[]
  history?: readonly HistoryTrade[]
  dataKind?: 'contract' | 'demo'
}

// L'export CSV est réservé à Admin, Super-Admin et God Mode (aucun rôle ne
// peut exporter en-deçà : viewer/trader/pro voient des données partielles).
export function canExportStats(role: UserRole): boolean {
  return requireRole(role, 'admin')
}

function limitHistory(
  history: readonly HistoryTrade[],
  limit: number = STATS_HISTORY_LIMIT,
): readonly HistoryTrade[] {
  return history.slice(0, limit)
}

export function createStatsReport(input: StatsInput): StatsReport {
  const level = realtimeAccessLevel(input.role)
  const synthetic = input.dataKind === 'demo'

  const baseGlobal: StatsGlobal = {
    pnl: 0,
    drawdownPct: 0,
    winRatePct: null,
    tradesCount: 0,
    masked: false,
    synthetic,
  }

  const showGlobal = level !== 'minimal'
  const showByAsset = level === 'partial' || level === 'full'
  const showByStrategy = level === 'full'
  const showHistory = level === 'partial' || level === 'full'
  const exportAvailable = canExportStats(input.role)

  return {
    level,
    global: showGlobal
      ? { ...(input.global ?? baseGlobal), masked: false, synthetic }
      : { ...baseGlobal, masked: true },
    byAsset: showByAsset ? input.byAsset ?? [] : [],
    byStrategy: showByStrategy ? input.byStrategy ?? [] : [],
    history: showHistory ? limitHistory(input.history ?? []) : [],
    historyLimit: STATS_HISTORY_LIMIT,
    exportAvailable,
    exportFormat: 'csv',
    dataKind: input.dataKind ?? 'contract',
  }
}

// Export CSV (contrat) : génère le texte en mémoire si le rôle est autorisé,
// renvoie `null` sinon. Aucun téléchargement, aucune URL, aucun réseau.
export function buildExportPayload(report: StatsReport, role: UserRole): string | null {
  if (!canExportStats(role)) return null
  const lines = [
    'kind,asset,strategy,pnl,count,side,win_rate_pct,synthetic',
    ...report.byAsset.map(
      (row) =>
        `asset,${row.asset},,${row.pnl.toFixed(2)},${row.tradesCount},,${row.winRatePct ?? ''},${row.synthetic}`,
    ),
    ...report.history.map(
      (row) =>
        `trade,${row.asset},${row.strategy},${row.pnl.toFixed(2)},1,${row.side},,${row.synthetic}`,
    ),
  ]
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// Fixtures de démonstration (publiques, marquées, sans aucune valeur réelle).
// ---------------------------------------------------------------------------

const demoGlobal: StatsGlobal = {
  pnl: 142.5,
  drawdownPct: 2.1,
  winRatePct: 58.3,
  tradesCount: 12,
  masked: false,
  synthetic: true,
}

const demoByAsset: readonly AssetStat[] = [
  { asset: 'BTC/USDT', pnl: 86.2, tradesCount: 5, winRatePct: 60.0, synthetic: true },
  { asset: 'ETH/USDT', pnl: 41.7, tradesCount: 4, winRatePct: 50.0, synthetic: true },
  { asset: 'SOL/USDT', pnl: 14.6, tradesCount: 3, winRatePct: 66.7, synthetic: true },
]

const demoByStrategy: readonly StrategyStat[] = [
  { strategy: 'trend-following', pnl: 74.9, tradesCount: 5, winRatePct: 60.0, synthetic: true },
  { strategy: 'breakout', pnl: 39.4, tradesCount: 4, winRatePct: 50.0, synthetic: true },
  { strategy: 'momentum', pnl: 28.2, tradesCount: 3, winRatePct: 66.7, synthetic: true },
]

const demoHistory: readonly HistoryTrade[] = [
  { id: 'DEMO-H1', asset: 'BTC/USDT', strategy: 'trend-following', side: 'long', pnl: 24.5, status: 'closed', synthetic: true },
  { id: 'DEMO-H2', asset: 'ETH/USDT', strategy: 'breakout', side: 'long', pnl: 18.2, status: 'closed', synthetic: true },
  { id: 'DEMO-H3', asset: 'SOL/USDT', strategy: 'momentum', side: 'short', pnl: 12.1, status: 'closed', synthetic: true },
  { id: 'DEMO-H4', asset: 'BTC/USDT', strategy: 'trend-following', side: 'long', pnl: -6.4, status: 'closed', synthetic: true },
  { id: 'DEMO-H5', asset: 'BNB/USDT', strategy: 'mean-reversion', side: 'long', pnl: 9.8, status: 'closed', synthetic: true },
  { id: 'DEMO-H6', asset: 'ETH/USDT', strategy: 'breakout', side: 'short', pnl: 15.6, status: 'closed', synthetic: true },
  { id: 'DEMO-H7', asset: 'XRP/USDT', strategy: 'momentum', side: 'long', pnl: 4.2, status: 'closed', synthetic: true },
  { id: 'DEMO-H8', asset: 'ADA/USDT', strategy: 'mean-reversion', side: 'long', pnl: -3.1, status: 'closed', synthetic: true },
  { id: 'DEMO-H9', asset: 'DOGE/USDT', strategy: 'breakout', side: 'short', pnl: 7.7, status: 'closed', synthetic: true },
  { id: 'DEMO-H10', asset: 'AVAX/USDT', strategy: 'trend-following', side: 'long', pnl: 5.9, status: 'closed', synthetic: true },
  { id: 'DEMO-H11', asset: 'BTC/USDT', strategy: 'momentum', side: 'long', pnl: 3.4, status: 'closed', synthetic: true },
  { id: 'DEMO-H12', asset: 'ETH/USDT', strategy: 'trend-following', side: 'short', pnl: -2.8, status: 'closed', synthetic: true },
]

export function createDemoStatsReport(role: UserRole = 'viewer'): StatsReport {
  return createStatsReport({
    role,
    global: demoGlobal,
    byAsset: demoByAsset,
    byStrategy: demoByStrategy,
    history: demoHistory,
    dataKind: 'demo',
  })
}
