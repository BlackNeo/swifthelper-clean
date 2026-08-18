import { describe, expect, test } from 'bun:test'
import { createDemoRealtimeSnapshot } from '../src/lib/realtime'
import { createDemoStatsReport } from '../src/lib/stats'
import { MACHINE_MAX_ORDERS } from '../src/lib/machine'

describe('Démo publique — fixtures synthétiques', () => {
  test('le snapshot de démo est marqué DEMO-ALPHA/SYN et sans exécution', () => {
    const demo = createDemoRealtimeSnapshot('pro')
    expect(demo.source).toBe('DEMO-ALPHA/SYN')
    expect(demo.dataKind).toBe('demo')
    expect(demo.executionAllowed).toBe(false)
    expect(demo.killSwitchActive).toBe(true)
    expect(demo.riskVetoSovereign).toBe(true)
    expect(demo.performance.synthetic).toBe(true)
    expect(demo.activeTrades.every((trade) => trade.synthetic)).toBe(true)
    expect(demo.activeTrades.length).toBeLessThanOrEqual(MACHINE_MAX_ORDERS)
  })

  test('le rapport de stats de démo est intégralement synthétique', () => {
    const demo = createDemoStatsReport('pro')
    expect(demo.dataKind).toBe('demo')
    expect(demo.global.synthetic).toBe(true)
    expect(demo.byAsset.every((row) => row.synthetic)).toBe(true)
    expect(demo.byStrategy.every((row) => row.synthetic)).toBe(true)
    expect(demo.history.every((row) => row.synthetic)).toBe(true)
  })

  test('aucune valeur de démo ne référence le cœur de stratégie interne', () => {
    const realtime = createDemoRealtimeSnapshot('pro')
    const stats = createDemoStatsReport('god_mode')
    const haystack = JSON.stringify([realtime, stats]).toLowerCase()
    for (const internal of ['sentinel', 'selector', 'ml', 'paper']) {
      expect(haystack).not.toContain(internal)
    }
  })

  test('aucune URL absolue dans les fixtures de démo', () => {
    const realtime = createDemoRealtimeSnapshot('pro')
    const stats = createDemoStatsReport('god_mode')
    expect(JSON.stringify([realtime, stats])).not.toMatch(/https?:\/\//)
  })
})
