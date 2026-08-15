// Indicateurs déterministes (fonctions pures) : EMA, ATR, +DI/-DI, ADX,
// breakout, momentum et volume. Aucun appel réseau, aucune horloge implicite.

import type { OhlcvCandle } from '../sentinel/types'
import {
  ATR_PERIOD,
  BREAKOUT_LOOKBACK,
  DI_PERIOD,
  EMA_FAST,
  EMA_MID,
  EMA_SLOW,
  MOMENTUM_PERIOD,
  SELECTOR_MIN_CANDLES,
  VOLUME_CONFIRM_RATIO,
  VOLUME_MA_PERIOD,
} from './constants'

export type IndicatorBundle = {
  emaFast: number
  emaMid: number
  emaSlow: number
  emaAlignedBull: boolean
  emaAlignedBear: boolean
  atr: number
  atrPct: number
  plusDI: number
  minusDI: number
  adx: number
  momentum: number
  breakoutBull: boolean
  breakoutBear: boolean
  volumeRatio: number
  volumeConfirmed: boolean
  feeCoverage: number
  valid: boolean
}

function emaLast(closes: readonly number[], period: number): number {
  if (closes.length === 0) return Number.NaN
  const k = 2 / (period + 1)
  let ema = closes[0]
  for (let i = 1; i < closes.length; i++) {
    ema = closes[i] * k + ema * (1 - k)
  }
  return ema
}

function trueRanges(candles: readonly OhlcvCandle[]): number[] {
  const ranges: number[] = []
  for (let i = 0; i < candles.length; i++) {
    if (i === 0) {
      ranges.push(candles[i].high - candles[i].low)
    } else {
      const current = candles[i]
      const previous = candles[i - 1]
      ranges.push(
        Math.max(
          current.high - current.low,
          Math.abs(current.high - previous.close),
          Math.abs(current.low - previous.close),
        ),
      )
    }
  }
  return ranges
}

function atr(candles: readonly OhlcvCandle[], period: number): number {
  if (candles.length < 2) return Number.NaN
  const ranges = trueRanges(candles)
  let smoothed = ranges[0]
  for (let i = 1; i < ranges.length; i++) {
    smoothed = (smoothed * (period - 1) + ranges[i]) / period
  }
  return smoothed
}

type DirectionalResult = { plusDI: number; minusDI: number; adx: number }

function directionalIndicators(candles: readonly OhlcvCandle[], period: number): DirectionalResult {
  if (candles.length < 2) return { plusDI: 0, minusDI: 0, adx: 0 }

  let smoothedPlus = 0
  let smoothedMinus = 0
  let smoothedTr = 0
  const dxSeries: number[] = []

  for (let i = 1; i < candles.length; i++) {
    const current = candles[i]
    const previous = candles[i - 1]
    const upMove = current.high - previous.high
    const downMove = previous.low - current.low
    const plusDm = upMove > downMove && upMove > 0 ? upMove : 0
    const minusDm = downMove > upMove && downMove > 0 ? downMove : 0
    const tr = Math.max(
      current.high - current.low,
      Math.abs(current.high - previous.close),
      Math.abs(current.low - previous.close),
    )

    if (i === 1) {
      smoothedPlus = plusDm
      smoothedMinus = minusDm
      smoothedTr = tr
    } else {
      smoothedPlus = (smoothedPlus * (period - 1) + plusDm) / period
      smoothedMinus = (smoothedMinus * (period - 1) + minusDm) / period
      smoothedTr = (smoothedTr * (period - 1) + tr) / period
    }

    const plusDi = smoothedTr > 0 ? (100 * smoothedPlus) / smoothedTr : 0
    const minusDi = smoothedTr > 0 ? (100 * smoothedMinus) / smoothedTr : 0
    const diSum = plusDi + minusDi
    dxSeries.push(diSum > 0 ? (100 * Math.abs(plusDi - minusDi)) / diSum : 0)
  }

  const plusDI = smoothedTr > 0 ? (100 * smoothedPlus) / smoothedTr : 0
  const minusDI = smoothedTr > 0 ? (100 * smoothedMinus) / smoothedTr : 0

  let adx = dxSeries.length > 0 ? dxSeries[0] : 0
  for (let i = 1; i < dxSeries.length; i++) {
    adx = (adx * (period - 1) + dxSeries[i]) / period
  }

  return { plusDI, minusDI, adx }
}

function breakout(
  candles: readonly OhlcvCandle[],
  lookback: number,
): { bull: boolean; bear: boolean } {
  if (candles.length < lookback + 2) return { bull: false, bear: false }
  const last = candles[candles.length - 1]
  let recentHigh = -Infinity
  let recentLow = Infinity
  for (let i = candles.length - 1 - lookback; i < candles.length - 1; i++) {
    recentHigh = Math.max(recentHigh, candles[i].high)
    recentLow = Math.min(recentLow, candles[i].low)
  }
  return { bull: last.close > recentHigh, bear: last.close < recentLow }
}

function momentum(closes: readonly number[], period: number): number {
  if (closes.length < period + 1) return 0
  const last = closes[closes.length - 1]
  const base = closes[closes.length - 1 - period]
  return base !== 0 ? (last - base) / base : 0
}

function volumeProfile(
  candles: readonly OhlcvCandle[],
  period: number,
): { volumeRatio: number; confirmed: boolean } {
  if (candles.length < period + 2) return { volumeRatio: 1, confirmed: false }
  const last = candles[candles.length - 1].volume
  let sum = 0
  for (let i = candles.length - 1 - period; i < candles.length - 1; i++) {
    sum += candles[i].volume
  }
  const average = sum / period
  const ratio = average > 0 ? last / average : 0
  return { volumeRatio: ratio, confirmed: ratio >= VOLUME_CONFIRM_RATIO }
}

export function computeIndicators(
  candles: readonly OhlcvCandle[],
  feeRate: number,
): IndicatorBundle {
  const closes = candles.map((candle) => candle.close)
  const lastClose = closes[closes.length - 1]

  const emaFast = emaLast(closes, EMA_FAST)
  const emaMid = emaLast(closes, EMA_MID)
  const emaSlow = emaLast(closes, EMA_SLOW)
  const atrValue = atr(candles, ATR_PERIOD)
  const { plusDI, minusDI, adx } = directionalIndicators(candles, DI_PERIOD)
  const mom = momentum(closes, MOMENTUM_PERIOD)
  const brk = breakout(candles, BREAKOUT_LOOKBACK)
  const vol = volumeProfile(candles, VOLUME_MA_PERIOD)

  const atrPct =
    Number.isFinite(lastClose) && lastClose !== 0 && Number.isFinite(atrValue)
      ? atrValue / lastClose
      : 0
  const feeCoverage = feeRate > 0 ? atrPct / feeRate : 0

  return {
    emaFast,
    emaMid,
    emaSlow,
    emaAlignedBull: emaFast > emaMid && emaMid > emaSlow,
    emaAlignedBear: emaFast < emaMid && emaMid < emaSlow,
    atr: atrValue,
    atrPct,
    plusDI,
    minusDI,
    adx,
    momentum: mom,
    breakoutBull: brk.bull,
    breakoutBear: brk.bear,
    volumeRatio: vol.volumeRatio,
    volumeConfirmed: vol.confirmed,
    feeCoverage,
    valid:
      candles.length >= SELECTOR_MIN_CANDLES &&
      Number.isFinite(lastClose) &&
      Number.isFinite(atrValue),
  }
}
