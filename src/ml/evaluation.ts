// Évaluation ML (Sprint 13, étape 6).
// Fonctions pures qui comparent une prédiction ML à un résultat paper DÉJÀ
// fourni (jamais calculé ici). Aucun réseau, aucun entraînement, aucun réglage
// de paramètres, aucune décision d'ordre. Les rapports sont analytiques :
// executionAllowed n'est ni lu ni modifié (le champ n'existe pas dans les
// sorties). Mêmes entrées → mêmes rapports (aucun aléa, aucune horloge).

import { marketRegimes, type MarketRegime } from '../sentinel/types'
import type { MlDirection } from './types'

// Comparaison prédiction ML / résultat paper. Les frais et le slippage ne
// sont admissibles que s'ils sont déjà validés (valeurs fournies).
export type PaperTradeResult = {
  prediction: MlDirection
  probability: number
  regime: MarketRegime
  outcome: MlDirection
  grossPnlPct: number
  feesPct: number
  slippagePct: number
}

function isDirection(value: unknown): value is MlDirection {
  return value === 'long' || value === 'short' || value === 'none'
}

function isValidResult(result: PaperTradeResult): boolean {
  return (
    isDirection(result.prediction) &&
    isDirection(result.outcome) &&
    (marketRegimes as readonly string[]).includes(result.regime) &&
    Number.isFinite(result.probability) &&
    Number.isFinite(result.grossPnlPct) &&
    Number.isFinite(result.feesPct) &&
    Number.isFinite(result.slippagePct)
  )
}

function isCorrect(prediction: MlDirection, outcome: MlDirection): boolean {
  return prediction === outcome
}

function netPnl(result: PaperTradeResult): number {
  return result.grossPnlPct - result.feesPct - result.slippagePct
}

// --- Précision, rappel, faux positifs, faux négatifs ---
// TP : prédiction directionnelle dont l'issue paper correspond.
// FP : prédiction directionnelle dont l'issue paper diffère (marché plat ou
//      direction opposée) — « fausse alarme ».
// FN : mouvement paper non anticipé (prédiction none alors que l'issue paper
//      est directionnelle) — « mouvement manqué ».
// TN : prédiction none et issue paper none.

export type ConfusionMetrics = {
  truePositives: number
  falsePositives: number
  falseNegatives: number
  trueNegatives: number
  precision: number | null
  recall: number | null
  accuracy: number | null
}

export function computeConfusion(results: readonly PaperTradeResult[]): ConfusionMetrics {
  let truePositives = 0
  let falsePositives = 0
  let falseNegatives = 0
  let trueNegatives = 0
  for (const r of results) {
    if (r.prediction !== 'none') {
      if (isCorrect(r.prediction, r.outcome)) truePositives += 1
      else falsePositives += 1
    } else if (r.outcome === 'none') {
      trueNegatives += 1
    } else {
      falseNegatives += 1
    }
  }
  const predicted = truePositives + falsePositives
  const moves = truePositives + falseNegatives
  const total = results.length
  return {
    truePositives,
    falsePositives,
    falseNegatives,
    trueNegatives,
    precision: predicted > 0 ? truePositives / predicted : null,
    recall: moves > 0 ? truePositives / moves : null,
    accuracy: total > 0 ? (truePositives + trueNegatives) / total : null,
  }
}

// --- Calibration simple ---
// Regroupe les prédictions en `binCount` intervalles de probabilité égaux sur
// [0, 1] et compare la probabilité moyenne du bin à sa justesse (fraction de
// prédictions correctes). L'erreur de calibration est l'écart moyen pondéré.

export type CalibrationBin = {
  bin: string
  lower: number
  upper: number
  count: number
  meanProbability: number | null
  accuracy: number | null
  contribution: number | null
}

export type CalibrationReport = {
  samples: number
  bins: readonly CalibrationBin[]
  calibrationError: number | null
}

export function computeCalibration(
  results: readonly PaperTradeResult[],
  binCount = 5,
): CalibrationReport {
  const count = Math.max(1, Math.floor(binCount))
  const width = 1 / count
  const probSums = new Array<number>(count).fill(0)
  const correctCounts = new Array<number>(count).fill(0)
  const counts = new Array<number>(count).fill(0)
  let samples = 0

  for (const r of results) {
    if (!Number.isFinite(r.probability)) continue
    samples += 1
    const index = Math.min(count - 1, Math.max(0, Math.floor(r.probability * count)))
    counts[index] += 1
    probSums[index] += r.probability
    if (isCorrect(r.prediction, r.outcome)) correctCounts[index] += 1
  }

  const bins: CalibrationBin[] = []
  for (let i = 0; i < count; i += 1) {
    const n = counts[i]
    const meanProbability = n > 0 ? probSums[i] / n : null
    const accuracy = n > 0 ? correctCounts[i] / n : null
    const contribution =
      samples > 0 && meanProbability !== null && accuracy !== null
        ? (n / samples) * Math.abs(meanProbability - accuracy)
        : null
    bins.push({
      bin: `${(i * width).toFixed(2)}–${((i + 1) * width).toFixed(2)}`,
      lower: i * width,
      upper: (i + 1) * width,
      count: n,
      meanProbability,
      accuracy,
      contribution,
    })
  }

  const calibrationError =
    samples > 0 ? bins.reduce((sum, b) => sum + (b.contribution ?? 0), 0) : null

  return { samples, bins, calibrationError }
}

// --- Stabilité par régime ---

export type RegimeSlice = {
  regime: MarketRegime
  count: number
  correct: number
  accuracy: number | null
  meanNetPnlPct: number | null
}

export function computeRegimeStability(results: readonly PaperTradeResult[]): readonly RegimeSlice[] {
  const slices = new Map<MarketRegime, { count: number; correct: number; netSum: number }>()
  for (const regime of marketRegimes) slices.set(regime, { count: 0, correct: 0, netSum: 0 })
  for (const r of results) {
    const slice = slices.get(r.regime)
    if (slice === undefined) continue
    slice.count += 1
    if (isCorrect(r.prediction, r.outcome)) slice.correct += 1
    slice.netSum += netPnl(r)
  }
  return marketRegimes.map((regime) => {
    const slice = slices.get(regime) as { count: number; correct: number; netSum: number }
    return {
      regime,
      count: slice.count,
      correct: slice.correct,
      accuracy: slice.count > 0 ? slice.correct / slice.count : null,
      meanNetPnlPct: slice.count > 0 ? slice.netSum / slice.count : null,
    }
  })
}

// --- Résultats LONG / SHORT ---

export type DirectionSlice = {
  direction: 'long' | 'short'
  predictions: number
  correct: number
  accuracy: number | null
  meanGrossPnlPct: number | null
  meanNetPnlPct: number | null
}

export type DirectionResults = {
  long: DirectionSlice
  short: DirectionSlice
}

export function computeDirectionResults(results: readonly PaperTradeResult[]): DirectionResults {
  const long = { predictions: 0, correct: 0, grossSum: 0, netSum: 0 }
  const short = { predictions: 0, correct: 0, grossSum: 0, netSum: 0 }
  for (const r of results) {
    if (r.prediction === 'long') {
      long.predictions += 1
      if (isCorrect(r.prediction, r.outcome)) long.correct += 1
      long.grossSum += r.grossPnlPct
      long.netSum += netPnl(r)
    } else if (r.prediction === 'short') {
      short.predictions += 1
      if (isCorrect(r.prediction, r.outcome)) short.correct += 1
      short.grossSum += r.grossPnlPct
      short.netSum += netPnl(r)
    }
  }
  return {
    long: slice('long', long),
    short: slice('short', short),
  }
}

function slice(
  direction: 'long' | 'short',
  acc: { predictions: number; correct: number; grossSum: number; netSum: number },
): DirectionSlice {
  return {
    direction,
    predictions: acc.predictions,
    correct: acc.correct,
    accuracy: acc.predictions > 0 ? acc.correct / acc.predictions : null,
    meanGrossPnlPct: acc.predictions > 0 ? acc.grossSum / acc.predictions : null,
    meanNetPnlPct: acc.predictions > 0 ? acc.netSum / acc.predictions : null,
  }
}

// --- Drawdown simulé ---
// Courbe d'équité = somme cumulée des PnL nets simulés (%).

export type DrawdownReport = {
  samples: number
  totalNetPnlPct: number
  peakEquityPct: number
  troughEquityPct: number
  maxDrawdownPct: number | null
}

export function computeSimulatedDrawdown(results: readonly PaperTradeResult[]): DrawdownReport {
  let equity = 0
  let peak = 0
  let trough = 0
  let maxDrawdown = 0
  for (const r of results) {
    equity += netPnl(r)
    peak = Math.max(peak, equity)
    maxDrawdown = Math.max(maxDrawdown, peak - equity)
    trough = Math.min(trough, equity)
  }
  return {
    samples: results.length,
    totalNetPnlPct: equity,
    peakEquityPct: peak,
    troughEquityPct: trough,
    maxDrawdownPct: results.length > 0 ? maxDrawdown : null,
  }
}

// --- Impact des frais / slippage (validés) ---

export type CostImpact = {
  samples: number
  totalGrossPnlPct: number
  totalFeesPct: number
  totalSlippagePct: number
  totalNetPnlPct: number
  netEffectPct: number
  profitableBeforeCosts: number
  profitableAfterCosts: number
  flippedToLoss: number
}

export function computeCostImpact(results: readonly PaperTradeResult[]): CostImpact {
  let gross = 0
  let fees = 0
  let slippage = 0
  let profitableBeforeCosts = 0
  let profitableAfterCosts = 0
  let flippedToLoss = 0
  for (const r of results) {
    gross += r.grossPnlPct
    fees += r.feesPct
    slippage += r.slippagePct
    const net = netPnl(r)
    if (r.grossPnlPct > 0) profitableBeforeCosts += 1
    if (net > 0) profitableAfterCosts += 1
    if (r.grossPnlPct > 0 && net <= 0) flippedToLoss += 1
  }
  return {
    samples: results.length,
    totalGrossPnlPct: gross,
    totalFeesPct: fees,
    totalSlippagePct: slippage,
    totalNetPnlPct: gross - fees - slippage,
    netEffectPct: -fees - slippage,
    profitableBeforeCosts,
    profitableAfterCosts,
    flippedToLoss,
  }
}

// --- Rapport agrégé ---

export type EvaluationReport = {
  sampleCount: number
  excludedCount: number
  confusion: ConfusionMetrics
  calibration: CalibrationReport
  regimeStability: readonly RegimeSlice[]
  directionResults: DirectionResults
  drawdown: DrawdownReport
  costImpact: CostImpact
}

export function evaluatePredictions(results: readonly PaperTradeResult[]): EvaluationReport {
  const valid = results.filter(isValidResult)
  return {
    sampleCount: valid.length,
    excludedCount: results.length - valid.length,
    confusion: computeConfusion(valid),
    calibration: computeCalibration(valid),
    regimeStability: computeRegimeStability(valid),
    directionResults: computeDirectionResults(valid),
    drawdown: computeSimulatedDrawdown(valid),
    costImpact: computeCostImpact(valid),
  }
}
