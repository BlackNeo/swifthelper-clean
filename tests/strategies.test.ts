import { describe, expect, test } from 'bun:test'
import {
  assetStrategies,
  canLaunchParallelTrade,
  getAssets,
  getStrategiesForAsset,
  selectAssetsByMomentum,
  strategyIds,
} from '../src/lib/strategies'
import { MACHINE_MAX_ORDERS, MACHINE_SELECTED_PAIRS, machinePairs } from '../src/lib/machine'

describe('Stratégies par actif', () => {
  test('chaque actif a exactement deux stratégies', () => {
    for (const asset of machinePairs) {
      expect(getStrategiesForAsset(asset)).toHaveLength(2)
    }
  })

  test('tous les actifs configurés sont dans les 8 paires de la machine', () => {
    const configured = new Set(assetStrategies.map((entry) => entry.asset))
    expect(configured.size).toBe(MACHINE_SELECTED_PAIRS)
    for (const asset of configured) {
      expect(machinePairs).toContain(asset)
    }
  })

  test('les stratégies référencées sont connues', () => {
    for (const entry of assetStrategies) {
      expect(strategyIds).toContain(entry.strategy)
    }
    expect(strategyIds).toHaveLength(4)
  })

  test('KPI bornés : risque ≤ 2 %, lookback positif, trades parallèles ≤ plafond', () => {
    for (const entry of assetStrategies) {
      expect(entry.kpi.riskPerTradePct).toBeGreaterThan(0)
      expect(entry.kpi.riskPerTradePct).toBeLessThanOrEqual(2)
      expect(entry.kpi.lookbackBars).toBeGreaterThan(0)
      expect(entry.kpi.maxParallelTrades).toBeGreaterThanOrEqual(1)
      expect(entry.kpi.maxParallelTrades).toBeLessThanOrEqual(MACHINE_MAX_ORDERS)
    }
  })

  test('BTC/USDT : trend-following + mean-reversion', () => {
    const btc = getStrategiesForAsset('BTC/USDT')
    expect(btc.map((entry) => entry.strategy).sort()).toEqual(['mean-reversion', 'trend-following'])
  })
})

describe('Sélection des actifs par momentum', () => {
  test('borne le nombre entre 1 et 8', () => {
    const ranked = [...machinePairs]
    expect(selectAssetsByMomentum(ranked, 0)).toHaveLength(1)
    expect(selectAssetsByMomentum(ranked, 99)).toHaveLength(MACHINE_SELECTED_PAIRS)
    expect(selectAssetsByMomentum(ranked, 5)).toHaveLength(5)
  })

  test('retourne le haut du classement, dans l’ordre', () => {
    const ranked = ['XRP/USDT', 'DOGE/USDT', 'ADA/USDT']
    expect(selectAssetsByMomentum(ranked, 2)).toEqual(['XRP/USDT', 'DOGE/USDT'])
  })

  test('déterministe : mêmes entrées → mêmes sorties', () => {
    const a = selectAssetsByMomentum([...machinePairs], 4)
    const b = selectAssetsByMomentum([...machinePairs], 4)
    expect(a).toEqual(b)
  })
})

describe('Trades en parallèle', () => {
  test('plafond global de 3', () => {
    expect(canLaunchParallelTrade(0)).toBe(true)
    expect(canLaunchParallelTrade(2)).toBe(true)
    expect(canLaunchParallelTrade(MACHINE_MAX_ORDERS)).toBe(false)
    expect(canLaunchParallelTrade(4)).toBe(false)
  })

  test('entrée négative refusée (fail-closed)', () => {
    expect(canLaunchParallelTrade(-1)).toBe(false)
  })

  test('plafond personnalisable borné au contrat', () => {
    expect(canLaunchParallelTrade(1, 2)).toBe(true)
    expect(canLaunchParallelTrade(2, 2)).toBe(false)
  })
})
