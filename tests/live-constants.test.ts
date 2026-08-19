// v1.0.0 — Phase 12 : brancher les constantes live (Phase 10) dans les dashboards.
//
// Deux niveaux de test, tous deux locaux et déterministes (aucun réseau réel) :
//  1. `filterLiveConstantsForRole` : grille d'accès par rôle sur un résultat live
//     (fonction pure, même logique que `getPublicConstantsForRole`) ;
//  2. branchement UI : les composants live et les pages existent, importent la
//     lib d'activation (`fetchLivePublicConstants`) et ne contiennent aucun appel
//     réseau direct, URL, timer ou aléa (les fichiers UI restent hors exemption RC).

import { describe, expect, test } from 'bun:test'
import { filterLiveConstantsForRole, type LiveFetchResult } from '../src/lib/api-public'

function sampleLiveResult(): LiveFetchResult {
  return {
    constants: [
      { id: 'btc-price', label: 'Prix BTC/USDT', provider: 'binance', unit: 'USDT', value: '65432.10', status: 'ok' },
      { id: 'btc-volume', label: 'Volume BTC/USDT 24h', provider: 'binance', unit: 'BTC', value: '12345.6789', status: 'ok' },
      { id: 'btc-market-cap', label: 'Capitalisation BTC', provider: 'coingecko', unit: 'USD', value: '1,280,000,000,000', status: 'ok' },
      { id: 'rsi-14', label: 'RSI (14)', provider: 'alphavantage', unit: 'index', value: '55.2', status: 'ok' },
      { id: 'sma-20', label: 'SMA (20)', provider: 'alphavantage', unit: 'USDT', value: '61000.50', status: 'ok' },
    ],
    callsMade: 5,
    rateLimited: false,
  }
}

describe('Constantes live — filtre par rôle (Phase 12)', () => {
  test('viewer ne voit que la capitalisation', () => {
    expect(filterLiveConstantsForRole(sampleLiveResult(), 'viewer').map((c) => c.id)).toEqual(['btc-market-cap'])
  })

  test('trader voit prix, volume et capitalisation (pas d’indicateurs)', () => {
    expect(filterLiveConstantsForRole(sampleLiveResult(), 'trader').map((c) => c.id)).toEqual([
      'btc-price',
      'btc-volume',
      'btc-market-cap',
    ])
  })

  test('pro voit comme trader (pas d’indicateurs)', () => {
    expect(filterLiveConstantsForRole(sampleLiveResult(), 'pro').map((c) => c.id)).toEqual([
      'btc-price',
      'btc-volume',
      'btc-market-cap',
    ])
  })

  test('admin et super_admin voient en plus le RSI (SMA exclue)', () => {
    const expected = ['btc-price', 'btc-volume', 'btc-market-cap', 'rsi-14']
    expect(filterLiveConstantsForRole(sampleLiveResult(), 'admin').map((c) => c.id)).toEqual(expected)
    expect(filterLiveConstantsForRole(sampleLiveResult(), 'super_admin').map((c) => c.id)).toEqual(expected)
  })

  test('god_mode voit toutes les constantes live, y compris la SMA', () => {
    expect(filterLiveConstantsForRole(sampleLiveResult(), 'god_mode').map((c) => c.id)).toEqual([
      'btc-price',
      'btc-volume',
      'btc-market-cap',
      'rsi-14',
      'sma-20',
    ])
  })

  test('le filtre conserve valeurs et statuts, sans muter le résultat source', () => {
    const result = sampleLiveResult()
    const before = JSON.stringify(result)
    const filtered = filterLiveConstantsForRole(result, 'viewer')
    expect(filtered[0]).toEqual(result.constants[2])
    expect(JSON.stringify(result)).toBe(before)
  })
})

describe('Branchement UI — composants des constantes live (Phase 12)', () => {
  const liveComponents = [
    'src/components/LiveConstantsPanel.tsx',
    'src/components/LivePrice.tsx',
    'src/components/LiveVolume.tsx',
    'src/components/LiveMetrics.tsx',
  ]

  test('les quatre composants existent', async () => {
    for (const file of liveComponents) {
      expect(await Bun.file(file).exists(), file).toBe(true)
    }
  })

  test('LiveConstantsPanel branche la lib d’activation et la grille par rôle', async () => {
    const panel = await Bun.file('src/components/LiveConstantsPanel.tsx').text()
    expect(panel).toContain('fetchLivePublicConstants')
    expect(panel).toContain('getPublicConstantsForRole')
    expect(panel).toContain('filterLiveConstantsForRole')
  })

  test('aucun appel réseau direct, URL, timer ni aléa dans les composants live', async () => {
    for (const file of liveComponents) {
      const source = await Bun.file(file).text()
      expect(source, file).not.toMatch(/\bfetch\s*\(/)
      expect(source, file).not.toMatch(/https?:\/\//)
      expect(source, file).not.toMatch(/\b(setInterval|setTimeout|cron)\b/)
      expect(source, file).not.toMatch(/\bMath\.random\b/)
      expect(source, file).not.toMatch(/\bDate\.now\b/)
    }
  })

  test('les dashboards et pages utilisent LiveConstantsPanel', async () => {
    const wiredPages = [
      'src/pages/GodModeDashboard.tsx',
      'src/pages/SuperAdminDashboard.tsx',
      'src/pages/AdminDashboard.tsx',
      'src/pages/ProDashboard.tsx',
      'src/pages/TraderDashboard.tsx',
      'src/pages/ViewerDashboard.tsx',
      'src/pages/DemoDashboard.tsx',
      'src/pages/TestSessionsPage.tsx',
    ]
    for (const file of wiredPages) {
      const source = await Bun.file(file).text()
      expect(source, file).toContain('LiveConstantsPanel')
    }
  })

  test('la démo publique reste sans réseau : LiveConstantsPanel en mode demo', async () => {
    const demo = await Bun.file('src/pages/DemoDashboard.tsx').text()
    expect(demo).toContain('<LiveConstantsPanel demo />')
    const panel = await Bun.file('src/components/LiveConstantsPanel.tsx').text()
    expect(panel).toContain("demo = false")
    expect(panel).toContain('DEMO_MOCK_VALUES')
    expect(panel).toContain('aucun appel réseau')
  })
})
