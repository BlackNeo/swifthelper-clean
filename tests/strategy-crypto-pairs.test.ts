// v1.0.0 — Phase 13 : page de l'ensemble des paires stratégies/crypto.
// Tests locaux et déterministes : lib pure (8 actifs × 2 stratégies = 16,
// marquage synthétique, cohérence avec src/lib/strategies.ts) + branchement UI.

import { describe, expect, test } from 'bun:test'
import { assetStrategies } from '../src/lib/strategies'
import {
  getStrategyCryptoPairs,
  getStrategyCryptoPairsForAsset,
  STRATEGY_CRYPTO_PAIRS_COUNT,
  strategyCryptoPairs,
  strategyCryptoPairsAreValid,
} from '../src/lib/strategy-crypto-pairs'

describe('Paires stratégies/crypto — lib pure', () => {
  test('exactement 16 paires (8 actifs × 2 stratégies), toutes synthétiques', () => {
    expect(strategyCryptoPairs).toHaveLength(STRATEGY_CRYPTO_PAIRS_COUNT)
    expect(strategyCryptoPairsAreValid()).toBe(true)
  })

  test('deux stratégies par actif, actifs identiques à la machine', () => {
    const assets = [...new Set(strategyCryptoPairs.map((entry) => entry.asset))]
    expect(assets).toHaveLength(8)
    for (const asset of assets) {
      expect(getStrategyCryptoPairsForAsset(asset)).toHaveLength(2)
    }
  })

  test('dérivé de la configuration machine (src/lib/strategies.ts)', () => {
    expect(strategyCryptoPairs).toHaveLength(assetStrategies.length)
    for (const entry of strategyCryptoPairs) {
      const source = assetStrategies.find(
        (item) => item.asset === entry.asset && item.strategy === entry.strategy,
      )
      expect(source, `${entry.asset} × ${entry.strategy}`).toBeDefined()
      if (source) {
        expect(entry.riskPerTradePct).toBe(source.kpi.riskPerTradePct)
        expect(entry.lookbackBars).toBe(source.kpi.lookbackBars)
        expect(entry.maxParallelTrades).toBe(source.kpi.maxParallelTrades)
      }
    }
  })

  test('déterministe : deux lectures identiques sont strictement égales', () => {
    expect(getStrategyCryptoPairs()).toEqual(getStrategyCryptoPairs())
  })

  test('aucune URL, aucun aléa dans les données', () => {
    expect(JSON.stringify(strategyCryptoPairs).toLowerCase()).not.toMatch(/https?:\/\//)
  })
})

describe('Page des paires stratégies/crypto — branchement UI', () => {
  test('la page et les composants existent', async () => {
    for (const file of [
      'src/pages/StrategyCryptoPairsPage.tsx',
      'src/components/StrategyCryptoPairsTable.tsx',
      'src/components/StrategyCryptoPairCard.tsx',
    ]) {
      expect(await Bun.file(file).exists(), file).toBe(true)
    }
  })

  test('la route /strategy-crypto-pairs est enregistrée dans App.tsx', async () => {
    const app = await Bun.file('src/App.tsx').text()
    expect(app).toContain("case '/strategy-crypto-pairs'")
    expect(app).toContain('<StrategyCryptoPairsPage />')
  })

  test('aucun appel réseau direct, URL, timer ni aléa dans les fichiers de la page', async () => {
    for (const file of [
      'src/lib/strategy-crypto-pairs.ts',
      'src/pages/StrategyCryptoPairsPage.tsx',
      'src/components/StrategyCryptoPairsTable.tsx',
      'src/components/StrategyCryptoPairCard.tsx',
    ]) {
      const source = await Bun.file(file).text()
      expect(source, file).not.toMatch(/\bfetch\s*\(/)
      expect(source, file).not.toMatch(/https?:\/\//)
      expect(source, file).not.toMatch(/\b(setInterval|setTimeout|cron)\b/)
      expect(source, file).not.toMatch(/\bMath\.random\b/)
      expect(source, file).not.toMatch(/\bDate\.now\b/)
    }
  })
})
