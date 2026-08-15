// Score composite sur 100 (déterministe, pur). Les six composantes :
// qualité de tendance (30), adéquation de volatilité (20), santé du volume (15),
// couverture des frais (20), liquidité (10), alignement du régime (5).

import { EXCESSIVE_VOLATILITY_RATIO } from '../sentinel/constants'
import type { MarketRegime } from '../sentinel/types'
import {
  ADX_STRONG,
  FEE_COVERAGE_TARGET,
  MIN_ATR_PCT,
  VOLUME_CONFIRM_RATIO,
  WEIGHT_FEE_COVERAGE,
  WEIGHT_LIQUIDITY,
  WEIGHT_REGIME_ALIGNMENT,
  WEIGHT_TREND_QUALITY,
  WEIGHT_VOLATILITY_FIT,
  WEIGHT_VOLUME_HEALTH,
} from './constants'
import type { IndicatorBundle } from './indicators'
import type { PaperDirection, ScoreBreakdown } from './types'

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function trendQuality(bundle: IndicatorBundle, direction: PaperDirection): number {
  if (direction === 'none') return 0
  let score = 0
  if (direction === 'long') {
    if (bundle.emaAlignedBull) score += 10
    if (bundle.plusDI > bundle.minusDI) score += 10
  } else {
    if (bundle.emaAlignedBear) score += 10
    if (bundle.minusDI > bundle.plusDI) score += 10
  }
  score += clamp(bundle.adx / ADX_STRONG, 0, 1) * 10
  return score
}

function volatilityFit(bundle: IndicatorBundle): number {
  const atrPct = bundle.atrPct
  if (!Number.isFinite(atrPct) || atrPct <= 0) return 0
  if (atrPct >= EXCESSIVE_VOLATILITY_RATIO) return 0
  if (atrPct < MIN_ATR_PCT) return WEIGHT_VOLATILITY_FIT * (atrPct / MIN_ATR_PCT)
  return WEIGHT_VOLATILITY_FIT
}

function volumeHealth(bundle: IndicatorBundle): number {
  return clamp(bundle.volumeRatio / VOLUME_CONFIRM_RATIO, 0, 1) * WEIGHT_VOLUME_HEALTH
}

function feeCoverageScore(bundle: IndicatorBundle): number {
  return clamp(bundle.feeCoverage / FEE_COVERAGE_TARGET, 0, 1) * WEIGHT_FEE_COVERAGE
}

function regimeAlignment(regime: MarketRegime, direction: PaperDirection): number {
  const aligned =
    (regime === 'bull' && direction === 'long') ||
    (regime === 'bear' && direction === 'short')
  return aligned ? WEIGHT_REGIME_ALIGNMENT : 0
}

export function scoreOpportunity(
  bundle: IndicatorBundle,
  direction: PaperDirection,
  liquidity: number,
  regime: MarketRegime,
): ScoreBreakdown {
  const trendQualityValue = round2(trendQuality(bundle, direction))
  const volatilityFitValue = round2(volatilityFit(bundle))
  const volumeHealthValue = round2(volumeHealth(bundle))
  const feeCoverageValue = round2(feeCoverageScore(bundle))
  const liquidityValue = round2(clamp(liquidity, 0, 1) * WEIGHT_LIQUIDITY)
  const regimeAlignmentValue = round2(regimeAlignment(regime, direction))
  const total =
    Math.round(
      (trendQualityValue +
        volatilityFitValue +
        volumeHealthValue +
        feeCoverageValue +
        liquidityValue +
        regimeAlignmentValue) *
        10,
    ) / 10

  return {
    trendQuality: trendQualityValue,
    volatilityFit: volatilityFitValue,
    volumeHealth: volumeHealthValue,
    feeCoverage: feeCoverageValue,
    liquidity: liquidityValue,
    regimeAlignment: regimeAlignmentValue,
    total,
  }
}
