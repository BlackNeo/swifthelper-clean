import { describe, expect, test } from 'bun:test'
import {
  STATS_HISTORY_LIMIT,
  buildExportPayload,
  canExportStats,
  createDemoStatsReport,
  createStatsReport,
  type HistoryTrade,
} from '../src/lib/stats'

const roles = ['viewer', 'trader', 'pro', 'admin', 'super_admin', 'god_mode'] as const

function sampleHistory(count: number): HistoryTrade[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `H${i}`,
    asset: 'BTC/USDT',
    strategy: 'trend-following',
    side: 'long' as const,
    pnl: 1,
    status: 'closed' as const,
    synthetic: true,
  }))
}

describe('canExportStats — export réservé à Admin et au-dessus', () => {
  test('admin, super_admin et god_mode peuvent exporter ; les autres non', () => {
    expect(canExportStats('viewer')).toBe(false)
    expect(canExportStats('trader')).toBe(false)
    expect(canExportStats('pro')).toBe(false)
    expect(canExportStats('admin')).toBe(true)
    expect(canExportStats('super_admin')).toBe(true)
    expect(canExportStats('god_mode')).toBe(true)
  })
})

describe('createStatsReport — filtrage par rôle', () => {
  test('viewer : performance masquée, aucune section', () => {
    const report = createStatsReport({ role: 'viewer', history: sampleHistory(3) })
    expect(report.global.masked).toBe(true)
    expect(report.byAsset).toHaveLength(0)
    expect(report.byStrategy).toHaveLength(0)
    expect(report.history).toHaveLength(0)
    expect(report.exportAvailable).toBe(false)
  })

  test('trader : performance globale visible, pas de détail', () => {
    const report = createStatsReport({ role: 'trader', history: sampleHistory(3) })
    expect(report.global.masked).toBe(false)
    expect(report.byAsset).toHaveLength(0)
    expect(report.byStrategy).toHaveLength(0)
    expect(report.history).toHaveLength(0)
  })

  test('pro : performance par actif + historique, pas de stratégies', () => {
    const report = createStatsReport({
      role: 'pro',
      byAsset: [{ asset: 'BTC/USDT', pnl: 10, tradesCount: 2, winRatePct: 50, synthetic: true }],
      history: sampleHistory(3),
    })
    expect(report.byAsset).toHaveLength(1)
    expect(report.history).toHaveLength(3)
    expect(report.byStrategy).toHaveLength(0)
    expect(report.exportAvailable).toBe(false)
  })

  test('admin / super_admin : par actif + historique + export, pas de stratégies', () => {
    for (const role of ['admin', 'super_admin'] as const) {
      const report = createStatsReport({
        role,
        byAsset: [{ asset: 'BTC/USDT', pnl: 10, tradesCount: 2, winRatePct: 50, synthetic: true }],
        byStrategy: [{ strategy: 'trend-following', pnl: 10, tradesCount: 2, winRatePct: 50, synthetic: true }],
        history: sampleHistory(2),
      })
      expect(report.byAsset).toHaveLength(1)
      expect(report.byStrategy).toHaveLength(0)
      expect(report.history).toHaveLength(2)
      expect(report.exportAvailable).toBe(true)
    }
  })

  test('god_mode : tout + export + performance par stratégie', () => {
    const report = createStatsReport({
      role: 'god_mode',
      byAsset: [{ asset: 'BTC/USDT', pnl: 10, tradesCount: 2, winRatePct: 50, synthetic: true }],
      byStrategy: [{ strategy: 'trend-following', pnl: 10, tradesCount: 2, winRatePct: 50, synthetic: true }],
      history: sampleHistory(2),
    })
    expect(report.byAsset).toHaveLength(1)
    expect(report.byStrategy).toHaveLength(1)
    expect(report.history).toHaveLength(2)
    expect(report.exportAvailable).toBe(true)
  })
})

describe('createStatsReport — historique borné', () => {
  test('l’historique est tronqué à STATS_HISTORY_LIMIT (10)', () => {
    const report = createStatsReport({ role: 'god_mode', history: sampleHistory(25) })
    expect(report.history).toHaveLength(STATS_HISTORY_LIMIT)
    expect(report.historyLimit).toBe(STATS_HISTORY_LIMIT)
  })
})

describe('buildExportPayload — contrat CSV', () => {
  test('payload généré pour admin+ avec en-tête et lignes', () => {
    const report = createStatsReport({
      role: 'admin',
      byAsset: [{ asset: 'BTC/USDT', pnl: 10, tradesCount: 2, winRatePct: 50, synthetic: true }],
      history: sampleHistory(1),
    })
    const payload = buildExportPayload(report, 'admin')
    expect(payload).not.toBeNull()
    expect(payload?.split('\n')[0]).toBe('kind,asset,strategy,pnl,count,side,win_rate_pct,synthetic')
    expect(payload?.split('\n').length).toBeGreaterThanOrEqual(3)
  })

  test('null pour les rôles non autorisés', () => {
    const report = createStatsReport({ role: 'viewer' })
    expect(buildExportPayload(report, 'viewer')).toBeNull()
    expect(buildExportPayload(report, 'trader')).toBeNull()
    expect(buildExportPayload(report, 'pro')).toBeNull()
  })
})

describe('createDemoStatsReport — fixtures de démonstration', () => {
  test('données marquées synthétiques, historique borné', () => {
    const demo = createDemoStatsReport('pro')
    expect(demo.dataKind).toBe('demo')
    expect(demo.global.synthetic).toBe(true)
    expect(demo.byAsset.every((row) => row.synthetic)).toBe(true)
    expect(demo.history.length).toBeLessThanOrEqual(STATS_HISTORY_LIMIT)
    expect(demo.history.every((row) => row.synthetic)).toBe(true)
  })
})
