import { describe, expect, test } from 'bun:test'
import {
  createDemoSnapshot,
  demoAssets,
  demoModes,
  demoPerformance,
  demoTrades,
} from '../src/lib/demo'
import { MACHINE_MAX_ORDERS, MACHINE_SELECTED_PAIRS } from '../src/lib/machine'

describe('Mode démo — fixtures mocks', () => {
  test('snapshot marqué DEMO-ALPHA/SYN et synthétique, garde-fous invariants', () => {
    const demo = createDemoSnapshot()
    expect(demo.source).toBe('DEMO-ALPHA/SYN')
    expect(demo.synthetic).toBe(true)
    expect(demo.executionAllowed).toBe(false)
    expect(demo.killSwitchActive).toBe(true)
    expect(demo.riskVetoSovereign).toBe(true)
    expect(demo.mode).toBe('advice')
  })

  test('mode par défaut conseil ; full_control affiché sans exécution', () => {
    expect(createDemoSnapshot().fullControlActive).toBe(false)
    const full = createDemoSnapshot('full_control')
    expect(full.mode).toBe('full_control')
    expect(full.fullControlActive).toBe(true)
    expect(full.executionAllowed).toBe(false)
    expect(createDemoSnapshot('inactive').mode).toBe('inactive')
    expect(demoModes).toEqual(['inactive', 'advice', 'full_control'])
  })

  test('actifs sélectionnés : entre 1 et 8, classés par momentum', () => {
    expect(demoAssets.length).toBeGreaterThanOrEqual(1)
    expect(demoAssets.length).toBeLessThanOrEqual(MACHINE_SELECTED_PAIRS)
    expect(createDemoSnapshot().maxAssets).toBe(MACHINE_SELECTED_PAIRS)
    const ranks = demoAssets.map((asset) => asset.rank).sort((a, b) => a - b)
    expect(ranks).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  test('deux stratégies par actif avec KPI', () => {
    const snapshot = createDemoSnapshot()
    const assets = [...new Set(snapshot.strategies.map((entry) => entry.asset))]
    expect(assets).toHaveLength(demoAssets.length)
    for (const asset of assets) {
      const strategies = snapshot.strategies.filter((entry) => entry.asset === asset)
      expect(strategies).toHaveLength(2)
      for (const entry of strategies) {
        expect(entry.kpi.riskPerTradePct).toBeGreaterThan(0)
        expect(entry.kpi.lookbackBars).toBeGreaterThan(0)
      }
    }
  })

  test('trades en cours : 3 maximum, statuts valides', () => {
    expect(demoTrades.length).toBeLessThanOrEqual(MACHINE_MAX_ORDERS)
    for (const trade of demoTrades) {
      expect(['open', 'closed', 'pending']).toContain(trade.status)
      expect(typeof trade.pnl).toBe('number')
    }
  })

  test('performance : PnL, drawdown, win rate, fermetures SL/TP', () => {
    expect(demoPerformance.winRatePct).toBeGreaterThan(0)
    expect(demoPerformance.drawdownPct).toBeGreaterThan(0)
    expect(demoPerformance.closedBySl + demoPerformance.closedByTp).toBeLessThanOrEqual(
      demoPerformance.tradesCount,
    )
  })

  test('déterministe : deux snapshots identiques sont strictement égaux', () => {
    expect(createDemoSnapshot()).toEqual(createDemoSnapshot())
  })

  test('aucune valeur de démo ne référence le cœur de stratégie interne, aucune URL', () => {
    const haystack = JSON.stringify(createDemoSnapshot()).toLowerCase()
    for (const internal of ['sentinel', 'selector', 'ml', 'paper']) {
      expect(haystack).not.toContain(internal)
    }
    expect(JSON.stringify(createDemoSnapshot())).not.toMatch(/https?:\/\//)
  })
})
