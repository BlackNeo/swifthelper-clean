import { describe, expect, test } from 'bun:test'
import {
  createDemoRealtimeSnapshot,
  createRealtimeSnapshot,
  limitActiveTrades,
  realtimeAccessLevel,
} from '../src/lib/realtime'
import { MACHINE_MAX_ORDERS, MACHINE_SELECTED_PAIRS } from '../src/lib/machine'

const roles = ['viewer', 'trader', 'pro', 'admin', 'super_admin', 'god_mode'] as const

describe('realtimeAccessLevel — niveaux par rôle', () => {
  test('mapping strict viewer < trader < pro/admin/super_admin < god_mode', () => {
    expect(realtimeAccessLevel('viewer')).toBe('minimal')
    expect(realtimeAccessLevel('trader')).toBe('limited')
    expect(realtimeAccessLevel('pro')).toBe('partial')
    expect(realtimeAccessLevel('admin')).toBe('partial')
    expect(realtimeAccessLevel('super_admin')).toBe('partial')
    expect(realtimeAccessLevel('god_mode')).toBe('full')
  })
})

describe('createRealtimeSnapshot — garde-fous invariants', () => {
  test('executionAllowed false, kill-switch et veto souverains pour tous les rôles', () => {
    for (const role of roles) {
      const snapshot = createRealtimeSnapshot({ role })
      expect(snapshot.executionAllowed).toBe(false)
      expect(snapshot.killSwitchActive).toBe(true)
      expect(snapshot.riskVetoSovereign).toBe(true)
    }
  })

  test('invariants préservés dans les trois modes (inactif, conseil, full-control)', () => {
    for (const mode of ['inactive', 'advice', 'full_control'] as const) {
      const snapshot = createRealtimeSnapshot({ role: 'god_mode', mode })
      expect(snapshot.mode).toBe(mode)
      expect(snapshot.executionAllowed).toBe(false)
      expect(snapshot.fullControlActive).toBe(mode === 'full_control')
    }
  })
})

describe('createRealtimeSnapshot — bornes de la machine', () => {
  test('actifs sélectionnés bornés entre 1 et 8', () => {
    const snapshot = createRealtimeSnapshot({ role: 'god_mode' })
    expect(snapshot.selectedAssets.length).toBeGreaterThanOrEqual(1)
    expect(snapshot.selectedAssets.length).toBeLessThanOrEqual(MACHINE_SELECTED_PAIRS)
    expect(snapshot.maxAssets).toBe(MACHINE_SELECTED_PAIRS)
  })

  test('trades en cours plafonnés à 3 (MACHINE_MAX_ORDERS)', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({
      id: `T${i}`,
      asset: 'BTC/USDT',
      strategy: 'trend-following',
      status: 'open' as const,
      synthetic: true,
    }))
    expect(limitActiveTrades(many).length).toBe(MACHINE_MAX_ORDERS)
    const snapshot = createRealtimeSnapshot({ role: 'pro', activeTrades: many })
    expect(snapshot.activeTrades.length).toBe(MACHINE_MAX_ORDERS)
    expect(snapshot.maxParallelTrades).toBe(MACHINE_MAX_ORDERS)
  })
})

describe('createRealtimeSnapshot — filtrage par rôle', () => {
  test('viewer : pas de stratégies, pas de trades, performance masquée', () => {
    const snapshot = createRealtimeSnapshot({ role: 'viewer' })
    expect(snapshot.level).toBe('minimal')
    expect(snapshot.strategiesByAsset).toHaveLength(0)
    expect(snapshot.activeTrades).toHaveLength(0)
    expect(snapshot.performance.masked).toBe(true)
  })

  test('trader : performance globale visible, pas de stratégies ni trades', () => {
    const snapshot = createRealtimeSnapshot({ role: 'trader' })
    expect(snapshot.level).toBe('limited')
    expect(snapshot.strategiesByAsset).toHaveLength(0)
    expect(snapshot.activeTrades).toHaveLength(0)
    expect(snapshot.performance.masked).toBe(false)
  })

  test('pro+ : stratégies et trades visibles', () => {
    const trades = [
      { id: 'T1', asset: 'BTC/USDT', strategy: 'trend-following', status: 'open' as const, synthetic: true },
    ]
    const snapshot = createRealtimeSnapshot({ role: 'pro', activeTrades: trades })
    expect(snapshot.strategiesByAsset.length).toBeGreaterThan(0)
    expect(snapshot.activeTrades).toHaveLength(1)
    expect(snapshot.performance.masked).toBe(false)
  })

  test('god_mode : vue complète', () => {
    const snapshot = createRealtimeSnapshot({ role: 'god_mode' })
    expect(snapshot.level).toBe('full')
    expect(snapshot.strategiesByAsset.length).toBeGreaterThan(0)
  })
})

describe('createRealtimeSnapshot — déterminisme', () => {
  test('deux appels identiques produisent des snapshots strictement égaux', () => {
    const a = createRealtimeSnapshot({ role: 'admin' })
    const b = createRealtimeSnapshot({ role: 'admin' })
    expect(a).toEqual(b)
  })
})

describe('createDemoRealtimeSnapshot — fixtures de démonstration', () => {
  test('données marquées synthétiques, aucune exécution', () => {
    const demo = createDemoRealtimeSnapshot('pro')
    expect(demo.dataKind).toBe('demo')
    expect(demo.source).toBe('DEMO-ALPHA/SYN')
    expect(demo.executionAllowed).toBe(false)
    expect(demo.performance.synthetic).toBe(true)
    expect(demo.activeTrades.every((trade) => trade.synthetic)).toBe(true)
    expect(demo.activeTrades.length).toBeLessThanOrEqual(MACHINE_MAX_ORDERS)
  })
})
