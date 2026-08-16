import { describe, expect, test } from 'bun:test'
import {
  computeCalibration,
  computeConfusion,
  computeCostImpact,
  computeDirectionResults,
  computeRegimeStability,
  computeSimulatedDrawdown,
  evaluatePredictions,
  type PaperTradeResult,
} from '../src/ml/evaluation'
import { marketRegimes } from '../src/sentinel/types'

// --- Fixtures ---

function sample(overrides: Partial<PaperTradeResult> = {}): PaperTradeResult {
  return {
    prediction: 'long',
    probability: 0.7,
    regime: 'bull',
    outcome: 'long',
    grossPnlPct: 2,
    feesPct: 0.1,
    slippagePct: 0.05,
    ...overrides,
  }
}

function net(s: PaperTradeResult): number {
  return s.grossPnlPct - s.feesPct - s.slippagePct
}

// --- Précision, rappel, faux positifs, faux négatifs ---

describe('Précision, rappel, faux positifs, faux négatifs', () => {
  test('tous les appels corrects → precision 1, recall 1', () => {
    const metrics = computeConfusion([
      sample({ prediction: 'long', outcome: 'long' }),
      sample({ prediction: 'short', outcome: 'short' }),
      sample({ prediction: 'none', outcome: 'none' }),
    ])
    expect(metrics.truePositives).toBe(2)
    expect(metrics.falsePositives).toBe(0)
    expect(metrics.falseNegatives).toBe(0)
    expect(metrics.trueNegatives).toBe(1)
    expect(metrics.precision).toBe(1)
    expect(metrics.recall).toBe(1)
    expect(metrics.accuracy).toBe(1)
  })

  test('faux positif : prédiction directionnelle sans mouvement paper', () => {
    const metrics = computeConfusion([sample({ prediction: 'long', outcome: 'none' })])
    expect(metrics.falsePositives).toBe(1)
    expect(metrics.truePositives).toBe(0)
    expect(metrics.precision).toBe(0)
    expect(metrics.recall).toBeNull()
  })

  test('faux négatif : mouvement paper manqué par une prédiction none', () => {
    const metrics = computeConfusion([sample({ prediction: 'none', outcome: 'long' })])
    expect(metrics.falseNegatives).toBe(1)
    expect(metrics.recall).toBe(0)
    expect(metrics.precision).toBeNull()
  })

  test('direction opposée = fausse alarme (FP), pas un mouvement manqué', () => {
    const metrics = computeConfusion([sample({ prediction: 'long', outcome: 'short' })])
    expect(metrics.falsePositives).toBe(1)
    expect(metrics.falseNegatives).toBe(0)
    expect(metrics.precision).toBe(0)
    expect(metrics.recall).toBeNull()
  })

  test('exactitude = fraction correcte (TP + TN)', () => {
    const metrics = computeConfusion([
      sample({ prediction: 'long', outcome: 'long' }),
      sample({ prediction: 'long', outcome: 'long' }),
      sample({ prediction: 'long', outcome: 'none' }),
      sample({ prediction: 'none', outcome: 'none' }),
    ])
    expect(metrics.accuracy).toBe(3 / 4)
    expect(metrics.precision).toBe(2 / 3)
  })

  test('entrée vide → compteurs à zéro, ratios null', () => {
    const metrics = computeConfusion([])
    expect(metrics).toEqual({
      truePositives: 0,
      falsePositives: 0,
      falseNegatives: 0,
      trueNegatives: 0,
      precision: null,
      recall: null,
      accuracy: null,
    })
  })
})

// --- Calibration simple ---

describe('Calibration simple', () => {
  test('bin équilibré (probabilité moyenne = justesse) → erreur 0', () => {
    const report = computeCalibration([
      sample({ prediction: 'long', outcome: 'long', probability: 0.5 }),
      sample({ prediction: 'long', outcome: 'none', probability: 0.5 }),
    ])
    expect(report.samples).toBe(2)
    const middle = report.bins[2]
    expect(middle.count).toBe(2)
    expect(middle.meanProbability).toBeCloseTo(0.5, 10)
    expect(middle.accuracy).toBeCloseTo(0.5, 10)
    expect(middle.contribution).toBeCloseTo(0, 10)
    expect(report.calibrationError).toBeCloseTo(0, 10)
  })

  test('probabilité sur-confante → erreur non nulle', () => {
    const report = computeCalibration([
      sample({ prediction: 'long', outcome: 'long', probability: 0.9 }),
    ])
    expect(report.bins[4].count).toBe(1)
    expect(report.bins[4].meanProbability).toBeCloseTo(0.9, 10)
    expect(report.bins[4].accuracy).toBeCloseTo(1, 10)
    expect(report.calibrationError).toBeCloseTo(0.1, 10)
  })

  test('probabilité à 1 → dernier bin (borne incluse)', () => {
    const report = computeCalibration([sample({ probability: 1 })])
    expect(report.bins[4].count).toBe(1)
    expect(report.bins[0].count).toBe(0)
  })

  test('probabilité non finie ignorée → échantillons nuls et erreur null', () => {
    const report = computeCalibration([sample({ probability: Number.NaN })])
    expect(report.samples).toBe(0)
    expect(report.calibrationError).toBeNull()
    expect(report.bins.every((b) => b.count === 0)).toBe(true)
  })

  test('déterminisme de la calibration', () => {
    const input = [
      sample({ probability: 0.55, outcome: 'long' }),
      sample({ probability: 0.6, outcome: 'none' }),
      sample({ probability: 0.8, outcome: 'short' }),
    ]
    expect(computeCalibration(input)).toEqual(computeCalibration(input))
  })
})

// --- Stabilité par régime ---

describe('Stabilité par régime', () => {
  test('agrégats par régime dans l’ordre fixe des régimes', () => {
    const slices = computeRegimeStability([
      sample({ regime: 'bull', outcome: 'long' }),
      sample({ regime: 'bull', outcome: 'long' }),
      sample({ regime: 'bull', outcome: 'none' }),
      sample({ regime: 'bear', prediction: 'short', outcome: 'short' }),
      sample({ regime: 'bear', prediction: 'short', outcome: 'none' }),
    ])
    expect(slices.map((s) => s.regime)).toEqual([...marketRegimes])
    const bull = slices.find((s) => s.regime === 'bull')
    const bear = slices.find((s) => s.regime === 'bear')
    expect(bull?.count).toBe(3)
    expect(bull?.correct).toBe(2)
    expect(bull?.accuracy).toBeCloseTo(2 / 3, 10)
    expect(bear?.count).toBe(2)
    expect(bear?.accuracy).toBeCloseTo(0.5, 10)
    expect(slices.find((s) => s.regime === 'unknown')?.count).toBe(0)
  })

  test('moyenne du PnL net par régime', () => {
    const slices = computeRegimeStability([
      sample({ regime: 'bull', grossPnlPct: 2, feesPct: 0.1, slippagePct: 0.05 }),
      sample({ regime: 'bull', grossPnlPct: 1, feesPct: 0.1, slippagePct: 0 }),
    ])
    const bull = slices.find((s) => s.regime === 'bull')
    const expectedMean = ((2 - 0.1 - 0.05) + (1 - 0.1)) / 2
    expect(bull?.meanNetPnlPct).toBeCloseTo(expectedMean, 10)
  })
})

// --- Résultats LONG / SHORT ---

describe('Résultats LONG / SHORT', () => {
  test('slices séparées avec précision et PnL moyens', () => {
    const results = [
      sample({ prediction: 'long', outcome: 'long', grossPnlPct: 3 }),
      sample({ prediction: 'long', outcome: 'long', grossPnlPct: 1 }),
      sample({ prediction: 'long', outcome: 'none', grossPnlPct: 0 }),
      sample({ prediction: 'short', outcome: 'short', grossPnlPct: 2 }),
      sample({ prediction: 'short', outcome: 'long', grossPnlPct: -1 }),
    ]
    const dir = computeDirectionResults(results)
    expect(dir.long.predictions).toBe(3)
    expect(dir.long.correct).toBe(2)
    expect(dir.long.accuracy).toBeCloseTo(2 / 3, 10)
    expect(dir.short.predictions).toBe(2)
    expect(dir.short.correct).toBe(1)
    expect(dir.short.accuracy).toBeCloseTo(0.5, 10)
    expect(dir.long.meanGrossPnlPct).toBeCloseTo(4 / 3, 10)
    expect(dir.short.meanNetPnlPct).toBeCloseTo((2 - 0.1 - 0.05 + (-1 - 0.1 - 0.05)) / 2, 10)
  })

  test('aucune prédiction dans une direction → slice à null', () => {
    const dir = computeDirectionResults([sample({ prediction: 'short', outcome: 'short' })])
    expect(dir.long.predictions).toBe(0)
    expect(dir.long.accuracy).toBeNull()
    expect(dir.short.accuracy).toBe(1)
  })
})

// --- Drawdown simulé ---

describe('Drawdown simulé', () => {
  test('courbe d’équité : pic puis creux', () => {
    const report = computeSimulatedDrawdown([
      sample({ grossPnlPct: 10, feesPct: 0, slippagePct: 0 }),
      sample({ grossPnlPct: -15, feesPct: 0, slippagePct: 0 }),
      sample({ grossPnlPct: 10, feesPct: 0, slippagePct: 0 }),
    ])
    expect(report.totalNetPnlPct).toBe(5)
    expect(report.peakEquityPct).toBe(10)
    expect(report.troughEquityPct).toBe(-5)
    expect(report.maxDrawdownPct).toBe(15)
  })

  test('PnL nets simulés (frais et slippage déduits)', () => {
    const report = computeSimulatedDrawdown([
      sample({ grossPnlPct: 10, feesPct: 1, slippagePct: 0.5 }),
      sample({ grossPnlPct: -5, feesPct: 1, slippagePct: 0.5 }),
    ])
    expect(report.totalNetPnlPct).toBe(2)
    expect(report.maxDrawdownPct).toBeCloseTo(6.5, 10)
  })

  test('entrée vide → maxDrawdown null', () => {
    const report = computeSimulatedDrawdown([])
    expect(report.samples).toBe(0)
    expect(report.maxDrawdownPct).toBeNull()
    expect(report.totalNetPnlPct).toBe(0)
  })
})

// --- Impact des frais / slippage ---

describe('Impact des frais / slippage', () => {
  test('totaux, effet net et trades retournés en perte', () => {
    const impact = computeCostImpact([
      sample({ grossPnlPct: 5, feesPct: 1, slippagePct: 0.5 }),
      sample({ grossPnlPct: 2, feesPct: 2.5, slippagePct: 0 }),
    ])
    expect(impact.samples).toBe(2)
    expect(impact.totalGrossPnlPct).toBe(7)
    expect(impact.totalFeesPct).toBe(3.5)
    expect(impact.totalSlippagePct).toBe(0.5)
    expect(impact.totalNetPnlPct).toBe(3)
    expect(impact.netEffectPct).toBe(-4)
    expect(impact.profitableBeforeCosts).toBe(2)
    expect(impact.profitableAfterCosts).toBe(1)
    expect(impact.flippedToLoss).toBe(1)
  })

  test('aucun trade retourné quand les coûts ne suffisent pas', () => {
    const impact = computeCostImpact([
      sample({ grossPnlPct: 5, feesPct: 0.1, slippagePct: 0.05 }),
    ])
    expect(impact.flippedToLoss).toBe(0)
    expect(impact.profitableAfterCosts).toBe(1)
  })
})

// --- Rapport agrégé ---

describe('Rapport agrégé', () => {
  test('cohérence entre les sections et déterminisme', () => {
    const input = [
      sample({ prediction: 'long', outcome: 'long', probability: 0.8, regime: 'bull' }),
      sample({ prediction: 'long', outcome: 'none', probability: 0.5, regime: 'transition' }),
      sample({ prediction: 'short', outcome: 'short', probability: 0.9, regime: 'bear' }),
      sample({ prediction: 'none', outcome: 'long', probability: 0.5, regime: 'bull' }),
    ]
    const report = evaluatePredictions(input)
    expect(report.sampleCount).toBe(4)
    expect(report.excludedCount).toBe(0)
    expect(report.confusion.truePositives).toBe(2)
    expect(report.confusion.falsePositives).toBe(1)
    expect(report.confusion.falseNegatives).toBe(1)
    expect(report.calibration.samples).toBe(4)
    expect(report.regimeStability).toHaveLength(marketRegimes.length)
    expect(report.directionResults.long.predictions).toBe(2)
    expect(report.drawdown.samples).toBe(4)
    expect(report.costImpact.samples).toBe(4)
    expect(evaluatePredictions(input)).toEqual(report)
  })

  test('échantillons invalides exclus et comptés', () => {
    const report = evaluatePredictions([
      sample({ grossPnlPct: Number.NaN }),
      sample({ regime: 'bogus' as never }),
      sample({ outcome: 'bogus' as never }),
      sample(),
    ])
    expect(report.sampleCount).toBe(1)
    expect(report.excludedCount).toBe(3)
    expect(report.confusion.truePositives).toBe(1)
  })

  test('aucune décision d’ordre ni executionAllowed dans les sorties', () => {
    const report = evaluatePredictions([sample(), sample({ prediction: 'short', outcome: 'none' })])
    const serialized = JSON.stringify(report)
    expect(serialized).not.toMatch(/executionAllowed|execution|broker|order/i)
    expect(report).not.toHaveProperty('executionAllowed')
  })
})

// --- Invariants du module ---

describe('Invariants du module', () => {
  test('absence de réseau, d’entraînement et d’aléa dans la source', async () => {
    const source = await Bun.file('src/ml/evaluation.ts').text()
    const forbiddenNetwork =
      /\b(fetch|XMLHttpRequest|WebSocket|EventSource|setInterval|setTimeout)\s*\(/g
    const forbiddenRandomness = /\b(Math\.random|Date\.now|new\s+Date)\s*\(/g
    const nodeImport = /from\s+['"]node:/
    expect(source).not.toMatch(forbiddenNetwork)
    expect(source).not.toMatch(forbiddenRandomness)
    expect(source).not.toMatch(nodeImport)
  })

  test('les fonctions de calcul sont pures et déterministes', () => {
    const input = [sample(), sample({ prediction: 'short', outcome: 'short' }), sample({ outcome: 'none' })]
    expect(computeConfusion(input)).toEqual(computeConfusion(input))
    expect(computeRegimeStability(input)).toEqual(computeRegimeStability(input))
    expect(computeDirectionResults(input)).toEqual(computeDirectionResults(input))
    expect(computeSimulatedDrawdown(input)).toEqual(computeSimulatedDrawdown(input))
    expect(computeCostImpact(input)).toEqual(computeCostImpact(input))
    expect(net(sample())).toBeCloseTo(2 - 0.1 - 0.05, 10)
  })
})
