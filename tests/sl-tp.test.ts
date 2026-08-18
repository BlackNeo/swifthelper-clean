import { describe, expect, test } from 'bun:test'
import {
  DEFAULT_SL_PCT,
  DEFAULT_TP_PCT,
  computeSlTpLevels,
  monitorSlTp,
} from '../src/risk/engine'

describe('computeSlTpLevels — calcul des niveaux', () => {
  test('entrée 100, SL −2 %, TP +4 % → SL 98, TP 104', () => {
    const levels = computeSlTpLevels(100)
    expect(levels).not.toBeNull()
    expect(levels?.stopLoss).toBeCloseTo(98, 6)
    expect(levels?.takeProfit).toBeCloseTo(104, 6)
  })

  test('niveaux personnalisés appliqués (SL −1 %, TP +2 %)', () => {
    const levels = computeSlTpLevels(200, 1, 2)
    expect(levels?.stopLoss).toBeCloseTo(198, 6)
    expect(levels?.takeProfit).toBeCloseTo(204, 6)
  })

  test('défauts documentés : SL 2 %, TP 4 %', () => {
    expect(DEFAULT_SL_PCT).toBe(2)
    expect(DEFAULT_TP_PCT).toBe(4)
  })

  test('entrées invalides → null (fail-closed, aucun niveau)', () => {
    expect(computeSlTpLevels(0)).toBeNull()
    expect(computeSlTpLevels(-100)).toBeNull()
    expect(computeSlTpLevels(NaN)).toBeNull()
    expect(computeSlTpLevels(100, 0)).toBeNull()
    expect(computeSlTpLevels(100, -2)).toBeNull()
    expect(computeSlTpLevels(100, 2, 0)).toBeNull()
    expect(computeSlTpLevels(100, 2, -4)).toBeNull()
  })
})

describe('monitorSlTp — fermeture automatique', () => {
  const entry = 100

  test('prix ≤ SL → fermeture par stop-loss (perte plafonnée)', () => {
    expect(monitorSlTp(entry, 98)).toEqual({ closed: true, reason: 'sl', closedAt: 98 })
    expect(monitorSlTp(entry, 97.5).reason).toBe('sl')
    expect(monitorSlTp(entry, 95).closed).toBe(true)
  })

  test('prix ≥ TP → fermeture par take-profit (gain plafonné)', () => {
    expect(monitorSlTp(entry, 104)).toEqual({ closed: true, reason: 'tp', closedAt: 104 })
    expect(monitorSlTp(entry, 105).reason).toBe('tp')
    expect(monitorSlTp(entry, 110).closed).toBe(true)
  })

  test('prix entre SL et TP → aucune fermeture (garde-fou)', () => {
    expect(monitorSlTp(entry, 98.5).closed).toBe(false)
    expect(monitorSlTp(entry, 100).closed).toBe(false)
    expect(monitorSlTp(entry, 101)).toEqual({ closed: false, reason: 'none' })
    expect(monitorSlTp(entry, 103).closed).toBe(false)
  })

  test('borne exacte : SL et TP sont des seuils inclusifs', () => {
    expect(monitorSlTp(entry, 98).reason).toBe('sl')
    expect(monitorSlTp(entry, 104).reason).toBe('tp')
  })

  test('niveaux invalides ou prix non fini → aucune fermeture (fail-closed)', () => {
    expect(monitorSlTp(0, 50)).toEqual({ closed: false, reason: 'none' })
    expect(monitorSlTp(entry, NaN)).toEqual({ closed: false, reason: 'none' })
    expect(monitorSlTp(entry, 98, 0)).toEqual({ closed: false, reason: 'none' })
  })

  test('SL évalué en premier : seuils dépassés simultanément → fermeture côté perte', () => {
    // Cas théorique (SL < TP) : si les deux conditions sont vraies, la
    // prudence côté perte prime.
    const result = monitorSlTp(entry, 90, 1, 0.1)
    expect(result.closed).toBe(true)
    expect(result.reason).toBe('sl')
  })
})
