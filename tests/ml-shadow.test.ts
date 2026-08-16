import { describe, expect, test } from 'bun:test'
import { runMlEngine, SUPPORTED_ENGINE_MODES } from '../src/ml/ml-engine'
import { evaluateShadow, SHADOW_MIN_CANDLES } from '../src/ml/deterministic-shadow'
import type { MlInput, MlOutput } from '../src/ml/types'
import type { OhlcvCandle } from '../src/sentinel/types'

// --- Fixtures ---

const CONTROLLED_TS = '2026-08-15T00:00:00.000Z'
const CANDLE_START = Date.parse('2026-08-14T00:00:00.000Z')

function candles(count: number): OhlcvCandle[] {
  const list: OhlcvCandle[] = []
  for (let i = 0; i < count; i += 1) {
    list.push({
      timestamp: new Date(CANDLE_START + i * 300_000).toISOString(),
      open: 100 + i,
      high: 101 + i,
      low: 99 + i,
      close: 100.5 + i,
      volume: 1000 + i,
    })
  }
  return list
}

function baseInput(overrides: Partial<MlInput> = {}): MlInput {
  return {
    mode: 'shadow',
    symbol: 'BTC/USDT',
    snapshot: {
      id: 'snap-001',
      symbol: 'BTC/USDT',
      source: 'fixture',
      capturedAt: '2026-08-14T23:59:00.000Z',
      timeframe: '5m',
      candles: candles(8),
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
      adx: 28,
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
    ...overrides,
  }
}

function bearishInput(overrides: Partial<MlInput> = {}): MlInput {
  return baseInput({
    regime: 'bear',
    direction: 'short',
    selectorScore: 30,
    riskVerdict: 'paper-ok',
    paperDecision: 'paper-short',
    indicators: { ...baseInput().indicators, adx: 30, rsi: 42, emaFast: 99.0, emaSlow: 100.5 },
    ...overrides,
  })
}

function strongBullishInput(overrides: Partial<MlInput> = {}): MlInput {
  return baseInput({
    selectorScore: 85,
    indicators: { ...baseInput().indicators, adx: 34, rsi: 66, breakout: true },
    ...overrides,
  })
}

// --- Mode disabled ---

describe('Mode disabled', () => {
  test('aucune prédiction, aucune recommandation, résultat indisponible', () => {
    const out = runMlEngine(baseInput({ mode: 'disabled' }))
    expect(out.mode).toBe('disabled')
    expect(out.prediction).toBe('none')
    expect(out.direction).toBe('none')
    expect(out.probability).toBe(0)
    expect(out.confidence).toBe(0)
    expect(out.uncertainty).toBe(1)
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.reasons.some((r) => r.includes('désactivé'))).toBe(true)
    expect(out.executionAllowed).toBe(false)
    expect(out.authorityOutcome.executionAllowed).toBe(false)
  })

  test('disabled court-circuite même une entrée invalide', () => {
    const out = runMlEngine(baseInput({ mode: 'disabled', featureVersion: 'nimporte-quoi' }))
    expect(out.mode).toBe('disabled')
    expect(out.prediction).toBe('none')
    expect(out.recommendedAction).toBe('no-trade')
  })
})

// --- Mode shadow : prédiction déterministe ---

describe('Mode shadow — prédiction déterministe', () => {
  test('entrée haussière → prédiction long, probabilité et confiance élevées', () => {
    const out = runMlEngine(baseInput())
    expect(out.mode).toBe('shadow')
    expect(out.prediction).toBe('long')
    expect(out.direction).toBe('long')
    expect(out.probability).toBeGreaterThan(0.5)
    expect(out.probability).toBeLessThanOrEqual(1)
    expect(out.confidence).toBeGreaterThan(0.5)
    expect(out.recommendedAction).toBe('rank-up')
    expect(out.executionAllowed).toBe(false)
  })

  test('entrée baissière → prédiction short, action rank-down', () => {
    const out = runMlEngine(bearishInput())
    expect(out.prediction).toBe('short')
    expect(out.direction).toBe('short')
    expect(out.probability).toBeGreaterThan(0.5)
    expect(out.recommendedAction).toBe('rank-down')
    expect(out.executionAllowed).toBe(false)
  })

  test('faux breakout estimé (breakout sans tendance) → wait', () => {
    const out = runMlEngine(
      baseInput({ indicators: { ...baseInput().indicators, breakout: true, adx: 14 } }),
    )
    expect(out.prediction).toBe('long')
    expect(out.falseBreakoutRisk).toBeGreaterThanOrEqual(0.7)
    expect(out.recommendedAction).toBe('wait')
    expect(out.executionAllowed).toBe(false)
  })

  test('direction indéterminée → wait, aucune prédiction directionnelle', () => {
    const out = runMlEngine(baseInput({ direction: 'none', regime: 'neutral', selectorScore: 50 }))
    expect(out.prediction).toBe('none')
    expect(out.probability).toBe(0.5)
    expect(out.recommendedAction).toBe('wait')
  })

  test('déterminisme : mêmes entrées → même sortie', () => {
    const inputs: MlInput[] = [baseInput(), bearishInput(), strongBullishInput()]
    for (const input of inputs) {
      expect(runMlEngine(input)).toEqual(runMlEngine(input))
    }
  })

  test('évaluateur shadow pur : déterminisme', () => {
    const features = {
      regime: 'bull' as const,
      direction: 'long' as const,
      selectorScore: 72,
      candleCount: 8,
      indicators: baseInput().indicators,
      featureVersion: 'features-v0.1',
      modelVersion: 'model-v0-shadow-none',
    }
    expect(evaluateShadow(features)).toEqual(evaluateShadow(features))
  })

  test('probabilités et confiance bornées dans [0, 1] sur un ensemble d’entrées', () => {
    const variants: MlInput[] = [
      baseInput(),
      bearishInput(),
      strongBullishInput(),
      baseInput({ direction: 'none', regime: 'transition', selectorScore: 55 }),
      baseInput({ selectorScore: 20, direction: 'short', regime: 'bear', indicators: { ...baseInput().indicators, rsi: 38, emaFast: 98.5, emaSlow: 101.2 } }),
      baseInput({ indicators: { ...baseInput().indicators, breakout: true, adx: 10 } }),
    ]
    for (const variant of variants) {
      const out = runMlEngine(variant)
      expect(out.probability).toBeGreaterThanOrEqual(0)
      expect(out.probability).toBeLessThanOrEqual(1)
      expect(out.confidence).toBeGreaterThanOrEqual(0)
      expect(out.confidence).toBeLessThanOrEqual(1)
      expect(out.uncertainty).toBeGreaterThanOrEqual(0)
      expect(out.uncertainty).toBeLessThanOrEqual(1)
      expect(out.falseBreakoutRisk).toBeGreaterThanOrEqual(0)
      expect(out.falseBreakoutRisk).toBeLessThanOrEqual(1)
      expect(out.regimeContinuationProbability).toBeGreaterThanOrEqual(0)
      expect(out.regimeContinuationProbability).toBeLessThanOrEqual(1)
    }
  })

  test('uncertainty = 1 − confidence', () => {
    for (const input of [baseInput(), bearishInput()]) {
      const out = runMlEngine(input)
      expect(out.uncertainty).toBeCloseTo(1 - out.confidence, 10)
    }
  })
})

// --- Données insuffisantes → no-trade ---

describe('Données insuffisantes → no-trade', () => {
  test('historique trop court → no-trade', () => {
    const out = runMlEngine(baseInput({ snapshot: { ...baseInput().snapshot, candles: candles(SHADOW_MIN_CANDLES - 1) } }))
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.prediction).toBe('none')
    expect(out.reasons.some((r) => r.includes('insuffisant'))).toBe(true)
  })

  test('volume absent → no-trade', () => {
    const out = runMlEngine(baseInput({ indicators: { ...baseInput().indicators, volume: null } }))
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.prediction).toBe('none')
  })

  test('trop peu d’indicateurs → no-trade', () => {
    const out = runMlEngine(
      baseInput({ indicators: { ...baseInput().indicators, atr: null, adx: null, rsi: null, ichimoku: null } }),
    )
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.prediction).toBe('none')
    expect(out.reasons.some((r) => r.includes('Indicateurs insuffisants'))).toBe(true)
  })

  test('aucune prédiction sur données insuffisantes', () => {
    const out = runMlEngine(baseInput({ indicators: { ...baseInput().indicators, volume: null } }))
    expect(out.probability).toBe(0)
    expect(out.confidence).toBe(0)
    expect(out.uncertainty).toBe(1)
  })
})

// --- Données contradictoires → no-trade ---

describe('Données contradictoires → no-trade', () => {
  test('direction long mais régime bear → no-trade', () => {
    const out = runMlEngine(baseInput({ regime: 'bear' }))
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.prediction).toBe('none')
    expect(out.reasons.some((r) => r.includes('contradictoires'))).toBe(true)
  })

  test('direction short mais régime bull → no-trade', () => {
    const out = runMlEngine(bearishInput({ regime: 'bull' }))
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.prediction).toBe('none')
  })
})

// --- Le ML ne modifie jamais la décision déterministe ---

describe('Le ML ne modifie jamais la décision déterministe', () => {
  test('Risk Engine no-trade → le ML ne peut pas autoriser', () => {
    const out = runMlEngine(baseInput({ riskVerdict: 'no-trade' }))
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.authorityOutcome.blocked).toBe(true)
    expect(out.authorityOutcome.blockedBy).toBe('risk-engine')
    expect(out.authorityOutcome.conflict).toBe(true)
    expect(out.authorityOutcome.deterministicWins).toBe(true)
    expect(out.executionAllowed).toBe(false)
  })

  test('Paper Engine no-trade → un plan rejeté reste rejeté', () => {
    const out = runMlEngine(baseInput({ paperDecision: 'no-trade' }))
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.authorityOutcome.blockedBy).toBe('paper-engine')
    expect(out.executionAllowed).toBe(false)
  })

  test('aucune sortie du moteur ne porte executionAllowed true', () => {
    const variants: MlInput[] = [
      baseInput(),
      baseInput({ riskVerdict: 'no-trade' }),
      baseInput({ paperDecision: 'no-trade' }),
      bearishInput(),
    ]
    for (const variant of variants) {
      const out = runMlEngine(variant)
      expect(out.executionAllowed).toBe(false)
      expect(out.authorityOutcome.executionAllowed).toBe(false)
    }
  })
})

// --- Modes non implémentés à cette étape ---

describe('Modes non implémentés à cette étape', () => {
  test('paper-assisted → no-trade explicite', () => {
    const out = runMlEngine(baseInput({ mode: 'paper-assisted' }))
    expect(out.mode).toBe('paper-assisted')
    expect(out.prediction).toBe('none')
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.reasons.some((r) => r.includes('non implémenté'))).toBe(true)
    expect(out.executionAllowed).toBe(false)
  })

  test('controlled-review → no-trade explicite', () => {
    const out = runMlEngine(baseInput({ mode: 'controlled-review' }))
    expect(out.mode).toBe('controlled-review')
    expect(out.prediction).toBe('none')
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.executionAllowed).toBe(false)
  })

  test('seuls disabled et shadow sont supportés à cette étape', () => {
    expect(SUPPORTED_ENGINE_MODES).toEqual(['disabled', 'shadow'])
  })
})

// --- Rejets de validation ---

describe('Rejets de validation', () => {
  test('mode live injecté → rejeté, no-trade', () => {
    const out = runMlEngine({ ...baseInput(), mode: 'live' } as unknown as MlInput)
    expect(out.prediction).toBe('none')
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.reasons.some((r) => r.includes('Entrée rejetée'))).toBe(true)
    expect(out.executionAllowed).toBe(false)
  })

  test('featureVersion invalide → rejetée, no-trade', () => {
    const out = runMlEngine(baseInput({ featureVersion: '1.0' }))
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.reasons.some((r) => r.includes('Entrée rejetée'))).toBe(true)
  })

  test('entrée contenant un secret → rejetée, no-trade', () => {
    const out = runMlEngine(
      ({ ...baseInput(), extra: 'sk-1234567890abcdef' } as unknown) as MlInput,
    )
    expect(out.recommendedAction).toBe('no-trade')
    expect(out.executionAllowed).toBe(false)
  })
})

// --- Invariants du module ---

describe('Invariants du module', () => {
  test('absence d’ordre réel, d’appel réseau et d’aléa dans les nouveaux modules', async () => {
    const files = ['src/ml/deterministic-shadow.ts', 'src/ml/ml-engine.ts']
    const forbiddenNetwork = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|setInterval|setTimeout)\s*\(/g
    const forbiddenOrder = /\b(placeOrder|createOrder|submitOrder|newOrder|sendOrder|cancelOrder|modifyOrder)\s*\(/i
    const forbiddenRandomness = /\b(Math\.random|Date\.now|new\s+Date)\s*\(/g
    const nodeImport = /from\s+['"]node:/

    for (const file of files) {
      const source = await Bun.file(file).text()
      expect(source).not.toMatch(forbiddenNetwork)
      expect(source).not.toMatch(forbiddenOrder)
      expect(source).not.toMatch(forbiddenRandomness)
      expect(source).not.toMatch(nodeImport)
    }
  })

  test('le type de sortie MlOutput porte executionAllowed false (littéral)', () => {
    const output: MlOutput = runMlEngine(baseInput())
    const flag: false = output.executionAllowed
    expect(flag).toBe(false)
  })

  test('déterminisme moteur : même batterie d’entrées → mêmes sorties', () => {
    const inputs: MlInput[] = [
      baseInput(),
      bearishInput(),
      baseInput({ riskVerdict: 'no-trade' }),
      baseInput({ direction: 'none', regime: 'neutral' }),
    ]
    for (const input of inputs) {
      expect(runMlEngine(input)).toEqual(runMlEngine(input))
    }
  })
})
