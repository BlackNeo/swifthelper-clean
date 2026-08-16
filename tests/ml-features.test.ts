import { describe, expect, test } from 'bun:test'
import { mlModes } from '../src/ml/types'
import { validateMlFeatures } from '../src/ml/feature-validation'
import type { FeatureValidationResult } from '../src/ml/feature-contract'

// --- Fixture valide ---

const CONTROLLED_TS = '2026-08-15T00:00:00.000Z'

function baseInput(): Record<string, unknown> {
  return {
    mode: 'shadow',
    symbol: 'BTC/USDT',
    snapshot: {
      id: 'snap-001',
      symbol: 'BTC/USDT',
      source: 'fixture',
      capturedAt: '2026-08-14T23:59:00.000Z',
      timeframe: '5m',
      candles: [
        { timestamp: '2026-08-14T23:00:00.000Z', open: 100, high: 101, low: 99, close: 100.5, volume: 1000 },
        { timestamp: '2026-08-14T23:05:00.000Z', open: 100.5, high: 102, low: 100, close: 101, volume: 1200 },
      ],
    },
    regime: 'bull',
    direction: 'long',
    selectorScore: 72,
    riskVerdict: 'paper-ok',
    paperDecision: 'paper-long',
    simulatedPnl: 12.5,
    drawdownPct: 0.02,
    indicators: {
      volume: 1000,
      atr: 1.2,
      adx: 24,
      rsi: 58,
      emaFast: 100.2,
      emaSlow: 99.5,
      ichimoku: 100.1,
      breakout: false,
      liquidity: 0.8,
      feeRate: 0.001,
      slippageRate: 0.0005,
    },
    featureVersion: 'features-v0.1',
    controlledTimestamp: CONTROLLED_TS,
  }
}

function input(overrides: Record<string, unknown> = {}): unknown {
  return { ...baseInput(), ...overrides }
}

function snapshot(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...(baseInput().snapshot as Record<string, unknown>), ...overrides }
}

function indicators(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...(baseInput().indicators as Record<string, unknown>), ...overrides }
}

// --- Contrat de base ---

describe('Contrat de base', () => {
  test('entrée valide → valid true et executionAllowed false', () => {
    const result = validateMlFeatures(input())
    expect(result.valid).toBe(true)
    if (result.valid) expect(result.executionAllowed).toBe(false)
  })

  test('chaque mode autorisé passe la validation', () => {
    for (const mode of mlModes) {
      const result = validateMlFeatures(input({ mode }))
      expect(result.valid).toBe(true)
    }
  })

  test('déterminisme : mêmes entrées → même résultat', () => {
    expect(validateMlFeatures(input())).toEqual(validateMlFeatures(input()))
    expect(validateMlFeatures(input({ selectorScore: 33 }))).toEqual(validateMlFeatures(input({ selectorScore: 33 })))
  })
})

// --- Rejets de structure ---

describe('Rejets de structure', () => {
  test('entrée non structurée rejetée', () => {
    expect(validateMlFeatures(null).valid).toBe(false)
    expect(validateMlFeatures(42).valid).toBe(false)
    expect(validateMlFeatures('BTC').valid).toBe(false)
  })

  test('mode live rejeté (interdit)', () => {
    const result = validateMlFeatures(input({ mode: 'live' }))
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.code).toBe('invalid-mode')
      expect(result.prediction).toBeNull()
      expect(result.executionAllowed).toBe(false)
      expect(result.reason.length).toBeGreaterThan(0)
    }
  })

  test('mode inconnu rejeté', () => {
    const result = validateMlFeatures(input({ mode: 'invented' }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('invalid-mode')
  })

  test('featureVersion invalide rejetée', () => {
    expect(validateMlFeatures(input({ featureVersion: 'features-v2' })).valid).toBe(false)
    expect(validateMlFeatures(input({ featureVersion: '1.0' })).valid).toBe(false)
    expect(validateMlFeatures(input({ featureVersion: undefined })).valid).toBe(false)
  })

  test('timestamp contrôlé illisible rejeté', () => {
    const result = validateMlFeatures(input({ controlledTimestamp: 'hier' }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('invalid-controlled-timestamp')
  })

  test('régime, direction, verdict Risk ou décision Paper inconnus rejetés', () => {
    expect(validateMlFeatures(input({ regime: 'moon' })).valid).toBe(false)
    expect(validateMlFeatures(input({ direction: 'diagonal' })).valid).toBe(false)
    expect(validateMlFeatures(input({ riskVerdict: 'approve-live' })).valid).toBe(false)
    expect(validateMlFeatures(input({ paperDecision: 'place-order' })).valid).toBe(false)
  })

  test('aucune bougie de replay → rejeté', () => {
    const result = validateMlFeatures(input({ snapshot: snapshot({ candles: [] }) }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('invalid-snapshot')
  })

  test('bougie non finie → rejetée', () => {
    const badCandle = { timestamp: '2026-08-14T23:00:00.000Z', open: Number.NaN, high: 101, low: 99, close: 100, volume: 1000 }
    const result = validateMlFeatures(input({ snapshot: snapshot({ candles: [badCandle] }) }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('non-finite-value')
  })

  test('high < low sur une bougie → rejeté', () => {
    const badCandle = { timestamp: '2026-08-14T23:00:00.000Z', open: 100, high: 98, low: 101, close: 100, volume: 1000 }
    expect(validateMlFeatures(input({ snapshot: snapshot({ candles: [badCandle] }) })).valid).toBe(false)
  })

  test('valeur numérique non finie → rejetée', () => {
    const result = validateMlFeatures(input({ selectorScore: Number.NaN }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('non-finite-value')
  })

  test('bornes : selectorScore, rsi, liquidité, drawdown', () => {
    expect(validateMlFeatures(input({ selectorScore: 120 })).valid).toBe(false)
    expect(validateMlFeatures(input({ selectorScore: -1 })).valid).toBe(false)
    expect(validateMlFeatures(input({ indicators: indicators({ rsi: 150 }) })).valid).toBe(false)
    expect(validateMlFeatures(input({ indicators: indicators({ liquidity: 1.5 }) })).valid).toBe(false)
    expect(validateMlFeatures(input({ drawdownPct: 1.5 })).valid).toBe(false)
  })
})

// --- Données interdites ---

describe('Données interdites', () => {
  test('source live rejetée (live-data)', () => {
    const result = validateMlFeatures(input({ snapshot: snapshot({ source: 'live' }) }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('live-data')
  })

  test('source hors replay rejetée', () => {
    expect(validateMlFeatures(input({ snapshot: snapshot({ source: 'external' }) })).valid).toBe(false)
  })

  test('bougie future (après le timestamp contrôlé) rejetée', () => {
    const futureCandle = {
      timestamp: '2026-08-15T01:00:00.000Z',
      open: 100,
      high: 101,
      low: 99,
      close: 100,
      volume: 1000,
    }
    const result = validateMlFeatures(input({ snapshot: snapshot({ candles: [futureCandle] }) }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('future-data')
  })

  test('snapshot capturé dans le futur rejeté', () => {
    const result = validateMlFeatures(input({ snapshot: snapshot({ capturedAt: '2026-08-15T12:00:00.000Z' }) }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('future-data')
  })

  test('email rejeté', () => {
    const result = validateMlFeatures(input({ contact: 'trader@example.com' }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('email')
  })

  test('clé API rejetée', () => {
    const result = validateMlFeatures(input({ extra: 'sk-1234567890abcdef' }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('api-key')
  })

  test('paramètre pending utilisé comme valeur rejeté', () => {
    const result = validateMlFeatures(
      input({ extra: { confidenceThreshold: { value: 0.8, status: 'pending' } } }),
    )
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('pending-parameter-used')
  })

  test('clé pending rejetée', () => {
    const result = validateMlFeatures(input({ extra: { pendingWeights: 1 } }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('pending-parameter-used')
  })

  test('donnée look-ahead ou label rejetée', () => {
    const result = validateMlFeatures(input({ extra: { futureLabel: 'up' } }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('look-ahead')
  })

  test('donnée personnelle rejetée', () => {
    const result = validateMlFeatures(input({ extra: { birthDate: '1990-01-01' } }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('personal-data')
  })

  test('identifiant brut rejeté', () => {
    const result = validateMlFeatures(input({ extra: { rawUserId: 'u-42' } }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('raw-identifier')
  })

  test('secret en clé rejeté', () => {
    const result = validateMlFeatures(input({ extra: { apiKey: 'abc' } }))
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.code).toBe('api-key')
  })

  test('toute entrée invalide → prediction null et executionAllowed false', () => {
    const invalidInputs: unknown[] = [
      input({ mode: 'live' }),
      input({ featureVersion: 'x' }),
      input({ snapshot: snapshot({ source: 'live' }) }),
      input({ contact: 'trader@example.com' }),
      input({ extra: 'sk-1234567890abcdef' }),
      input({ extra: { status: 'pending' } }),
    ]
    for (const bad of invalidInputs) {
      const result = validateMlFeatures(bad)
      expect(result.valid).toBe(false)
      if (!result.valid) {
        expect(result.prediction).toBeNull()
        expect(result.executionAllowed).toBe(false)
        expect(result.reason.length).toBeGreaterThan(0)
      }
    }
  })
})

// --- Invariants du module ---

describe('Invariants du module', () => {
  test('absence d’ordre réel et d’appel réseau dans src/ml', async () => {
    const files = [
      'src/ml/types.ts',
      'src/ml/config.ts',
      'src/ml/feature-contract.ts',
      'src/ml/feature-validation.ts',
    ]
    const forbiddenNetwork = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|setInterval|setTimeout)\s*\(/g
    const forbiddenOrder = /\b(placeOrder|createOrder|submitOrder|newOrder|sendOrder|cancelOrder|modifyOrder)\s*\(/i
    const nodeImport = /from\s+['"]node:/

    for (const file of files) {
      const source = await Bun.file(file).text()
      expect(source).not.toMatch(forbiddenNetwork)
      expect(source).not.toMatch(forbiddenOrder)
      expect(source).not.toMatch(nodeImport)
    }
  })

  test('le type FeatureValidationResult porte executionAllowed false', () => {
    const ok: FeatureValidationResult = { valid: true, executionAllowed: false }
    const ko: FeatureValidationResult = {
      valid: false,
      code: 'live-data',
      reason: 'x',
      prediction: null,
      executionAllowed: false,
    }
    expect(ok).toEqual({ valid: true, executionAllowed: false })
    expect(ko.executionAllowed).toBe(false)
  })
})
