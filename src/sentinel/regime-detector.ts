// Swift Sentinel — détecteur de régime (observe-only, fonction pure).
// Aucun appel réseau, aucune horloge implicite, aucun état global.

import type {
  DataQuality,
  MarketDirection,
  MarketRegime,
  OhlcvCandle,
  RegimeAssessment,
  RiskFlag,
} from './types'
import {
  EXCESSIVE_VOLATILITY_RATIO,
  MIN_CANDLES,
  RECENT_LOOKBACK,
  SIGN_EPSILON,
  TREND_BIAS,
} from './constants'

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0
  let total = 0
  for (const value of values) total += value
  return total / values.length
}

function signOf(value: number): -1 | 0 | 1 {
  if (value > SIGN_EPSILON) return 1
  if (value < -SIGN_EPSILON) return -1
  return 0
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

type ValidationResult = {
  quality: DataQuality
  riskFlags: RiskFlag[]
  reasons: string[]
}

function validateCandles(candles: readonly OhlcvCandle[]): ValidationResult {
  const riskFlags: RiskFlag[] = []
  const reasons: string[] = []

  if (candles.length === 0) {
    return {
      quality: 'incomplete',
      riskFlags: ['insufficient-data'],
      reasons: ['Aucune bougie OHLCV disponible.'],
    }
  }

  if (candles.length < MIN_CANDLES) {
    riskFlags.push('insufficient-data')
    reasons.push(
      `Données insuffisantes : ${candles.length} bougie(s) au lieu d'un minimum de ${MIN_CANDLES}.`,
    )
  }

  let nonFinite = false
  let invalidCandle = false
  let invalidTimestamp = false
  let nonAscending = false
  let totalVolume = 0
  let previousTimestamp: number | null = null

  for (const candle of candles) {
    const fields = [candle.open, candle.high, candle.low, candle.close, candle.volume]
    if (fields.some((value) => !Number.isFinite(value))) {
      nonFinite = true
    } else {
      if (candle.high < candle.low) invalidCandle = true
      if (candle.close < candle.low || candle.close > candle.high) invalidCandle = true
      if (candle.open < candle.low || candle.open > candle.high) invalidCandle = true
      if (candle.volume < 0) invalidCandle = true
      totalVolume += candle.volume
    }

    const parsed = Date.parse(candle.timestamp)
    if (Number.isNaN(parsed)) {
      invalidTimestamp = true
      continue
    }
    if (previousTimestamp !== null && parsed <= previousTimestamp) {
      nonAscending = true
    }
    previousTimestamp = parsed
  }

  if (nonFinite) {
    riskFlags.push('non-finite-value')
    reasons.push('Valeur non finie détectée dans les champs OHLCV.')
  }
  if (invalidCandle) {
    riskFlags.push('invalid-candle')
    reasons.push('Bougie incohérente : relation high/low/open/close invalide.')
  }
  if (invalidTimestamp || nonAscending) {
    riskFlags.push('gap-in-series')
    reasons.push('Série temporelle incohérente : horodatages invalides ou non croissants.')
  }
  if (totalVolume <= 0) {
    riskFlags.push('low-volume')
    reasons.push('Volume nul ou négatif : liquidité insuffisante.')
  }

  const hasInvalid = nonFinite || invalidCandle || invalidTimestamp
  const hasIncomplete = riskFlags.includes('insufficient-data') || nonAscending

  return {
    quality: hasInvalid ? 'invalid' : hasIncomplete ? 'incomplete' : 'valid',
    riskFlags,
    reasons,
  }
}

export function detectRegime(candles: readonly OhlcvCandle[]): RegimeAssessment {
  const { quality, riskFlags, reasons } = validateCandles(candles)

  if (quality !== 'valid') {
    return {
      regime: 'unknown',
      direction: 'none',
      dataQuality: quality,
      confidence: 0,
      reasons,
      riskFlags,
    }
  }

  const closes = candles.map((candle) => candle.close)
  const firstClose = closes[0]
  const lastClose = closes[closes.length - 1]
  const averageClose = mean(closes)
  const middleIndex = Math.floor(closes.length / 2)
  const middleClose = closes[middleIndex]
  const recentIndex = Math.max(0, closes.length - 1 - RECENT_LOOKBACK)
  const recentClose = closes[recentIndex]

  const windowChange = averageClose !== 0 ? (lastClose - firstClose) / averageClose : 0
  const bias = averageClose !== 0 ? (lastClose - averageClose) / averageClose : 0
  const earlyChange = firstClose !== 0 ? (middleClose - firstClose) / firstClose : 0
  const lateChange = middleClose !== 0 ? (lastClose - middleClose) / middleClose : 0
  const recentChange = recentClose !== 0 ? (lastClose - recentClose) / recentClose : 0

  const averageRange = mean(candles.map((candle) => candle.high - candle.low))
  const volatilityRatio = averageClose !== 0 ? averageRange / averageClose : 0

  const winSign = signOf(windowChange)
  const recSign = signOf(recentChange)
  const earlySign = signOf(earlyChange)
  const lateSign = signOf(lateChange)

  const biasUp = bias >= TREND_BIAS
  const biasDown = bias <= -TREND_BIAS

  const nextRiskFlags = [...riskFlags]
  const nextReasons = [...reasons]

  let regime: MarketRegime
  let confidence = 0

  if (earlySign !== 0 && lateSign !== 0 && earlySign !== lateSign) {
    regime = 'transition'
    confidence = 0.5
    nextReasons.push('Transition détectée : le momentum a changé de direction sur la fenêtre.')
  } else if (biasUp && (winSign < 0 || recSign < 0)) {
    regime = 'neutral'
    confidence = 0.2
    nextRiskFlags.push('contradictory-signal')
    nextReasons.push(
      'Signal contradictoire : clôture au-dessus de la moyenne mais momentum non aligné.',
    )
  } else if (biasDown && (winSign > 0 || recSign > 0)) {
    regime = 'neutral'
    confidence = 0.2
    nextRiskFlags.push('contradictory-signal')
    nextReasons.push(
      'Signal contradictoire : clôture sous la moyenne mais momentum non aligné.',
    )
  } else if (biasUp) {
    regime = 'bull'
    nextReasons.push('Tendance haussière : clôture au-dessus de la moyenne et momentum aligné.')
  } else if (biasDown) {
    regime = 'bear'
    nextReasons.push('Tendance baissière : clôture sous la moyenne et momentum aligné.')
  } else {
    regime = 'neutral'
    confidence = 0.3
    nextReasons.push('Marché sans direction nette.')
  }

  if (regime === 'bull' || regime === 'bear') {
    const directionSign = regime === 'bull' ? 1 : -1
    confidence = 0.55
    if (winSign === directionSign) confidence += 0.15
    if (recSign === directionSign) confidence += 0.15
    if (closes.length >= MIN_CANDLES * 2) confidence += 0.1
  }

  if (volatilityRatio > EXCESSIVE_VOLATILITY_RATIO) {
    nextRiskFlags.push('excessive-volatility')
    nextReasons.push('Volatilité excessive : amplitude moyenne relative élevée.')
    if (regime === 'bull' || regime === 'bear') {
      confidence = clamp01(confidence - 0.25)
    }
  }

  confidence = clamp01(confidence)

  const direction: MarketDirection =
    regime === 'bull' ? 'long' : regime === 'bear' ? 'short' : 'none'

  return {
    regime,
    direction,
    dataQuality: quality,
    confidence,
    reasons: nextReasons,
    riskFlags: nextRiskFlags,
  }
}
