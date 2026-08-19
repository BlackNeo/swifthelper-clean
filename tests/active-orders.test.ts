// v1.0.0 — Phase 13 : encart des ordres en cours.
// Tests locaux et déterministes : lib pure (plafond 3, statuts, SL/TP
// cohérents avec le Risk Engine, marquage synthétique) + intégration UI
// (encart présent dans les dashboards, la démo et les sessions de test).

import { describe, expect, test } from 'bun:test'
import {
  ACTIVE_ORDERS_MAX,
  activeOrders,
  activeOrdersAreValid,
  canOpenMoreOrders,
  getActiveOrders,
} from '../src/lib/active-orders'

describe('Ordres en cours — lib pure', () => {
  test('plafond global de la machine respecté (3 ordres maximum)', () => {
    expect(ACTIVE_ORDERS_MAX).toBe(3)
    expect(activeOrders.length).toBeLessThanOrEqual(ACTIVE_ORDERS_MAX)
  })

  test('statuts et côtés valides, toutes les entrées synthétiques', () => {
    expect(activeOrdersAreValid()).toBe(true)
    for (const order of activeOrders) {
      expect(['open', 'pending', 'closed']).toContain(order.status)
      expect(['long', 'short']).toContain(order.side)
      expect(order.synthetic).toBe(true)
    }
  })

  test('SL/TP cohérents avec le Risk Engine (entrée × (1 − 2 %) / × (1 + 4 %))', () => {
    const btc = activeOrders.find((order) => order.id === 'ORD-DEMO-001')
    expect(btc).toBeDefined()
    expect(btc?.entryPrice).toBe('100,00')
    expect(btc?.sl).toBe('98,00')
    expect(btc?.tp).toBe('104,00')
  })

  test('capacité de lancement : bornée entre 0 et 3', () => {
    expect(canOpenMoreOrders(0)).toBe(true)
    expect(canOpenMoreOrders(2)).toBe(true)
    expect(canOpenMoreOrders(3)).toBe(false)
    expect(canOpenMoreOrders(-1)).toBe(false)
  })

  test('déterministe : deux lectures identiques sont strictement égales', () => {
    expect(getActiveOrders()).toEqual(getActiveOrders())
  })

  test('aucune URL, aucun aléa dans les données', () => {
    expect(JSON.stringify(activeOrders).toLowerCase()).not.toMatch(/https?:\/\//)
  })
})

describe('Encart des ordres — intégration UI', () => {
  test('le composant existe et est intégré dans les dashboards, la démo et les sessions de test', async () => {
    expect(await Bun.file('src/components/ActiveOrdersPanel.tsx').exists()).toBe(true)
    const integratedPages = [
      'src/pages/GodModeDashboard.tsx',
      'src/pages/SuperAdminDashboard.tsx',
      'src/pages/AdminDashboard.tsx',
      'src/pages/ProDashboard.tsx',
      'src/pages/TraderDashboard.tsx',
      'src/pages/ViewerDashboard.tsx',
      'src/pages/DemoDashboard.tsx',
      'src/pages/TestSessionsPage.tsx',
    ]
    for (const file of integratedPages) {
      const source = await Bun.file(file).text()
      expect(source, file).toContain('ActiveOrdersPanel')
    }
  })

  test('aucun appel réseau direct, URL, timer ni aléa dans l’encart', async () => {
    for (const file of ['src/lib/active-orders.ts', 'src/components/ActiveOrdersPanel.tsx']) {
      const source = await Bun.file(file).text()
      expect(source, file).not.toMatch(/\bfetch\s*\(/)
      expect(source, file).not.toMatch(/https?:\/\//)
      expect(source, file).not.toMatch(/\b(setInterval|setTimeout|cron)\b/)
      expect(source, file).not.toMatch(/\bMath\.random\b/)
      expect(source, file).not.toMatch(/\bDate\.now\b/)
    }
  })
})

describe('Injections des données de test/démo (Phase 13)', () => {
  test('temps réel : bascule machine/démo branchée sur la vue démo existante', async () => {
    const page = await Bun.file('src/pages/RealtimeDashboard.tsx').text()
    expect(page).toContain('createDemoRealtimeSnapshot')
    expect(page).toContain("view === 'demo'")
    expect(page).toContain('Vue démo (mocks)')
  })

  test('stratégies : bascule configuration machine / aperçu démo branchée', async () => {
    const page = await Bun.file('src/pages/StrategiesPage.tsx').text()
    expect(page).toContain('demoStrategies')
    expect(page).toContain('assetStrategies')
    expect(page).toContain('Aperçu démo (mocks)')
  })
})
