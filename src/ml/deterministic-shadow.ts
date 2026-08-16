// Évaluateur shadow déterministe (Sprint 13, étape 4).
// Modèle local, pur et déterministe : aucune API, aucun modèle externe, aucun
// entraînement, aucun réseau, aucun aléa. Même entrée → même sortie.
// Le shadow model est strictement informatif : il ne peut ni ouvrir une
// position, ni envoyer un ordre, ni passer en live, ni modifier un garde-fou.
// Toutes les probabilités et la confiance sont bornées dans [0, 1].
// Données insuffisantes ou contradictoires → no-trade.

import type { MarketDirection, MarketRegime } from '../sentinel/types'
import type { MlAction, MlDirection, MlIndicatorFeatures } from './types'

export const SHADOW_MIN_CANDLES = 5
export const SHADOW_MIN_AVAILABLE_INDICATORS = 3
export const SHADOW_HIGH_CONFIDENCE = 0.6
export const SHADOW_WATCH_CONFIDENCE = 0.45
export const SHADOW_STRONG_PROBABILITY = 0.62
export const SHADOW_FALSE_BREAKOUT_HARD_RISK = 0.6

export type ShadowFeatures = {
  regime: MarketRegime
  direction: MarketDirection
  selectorScore: number
  candleCount: number
  indicators: MlIndicatorFeatures
  featureVersion: string
  modelVersion: string
}

export type ShadowVerdict = {
  prediction: MlDirection
  probability: number
  confidence: number
  uncertainty: number
  falseBreakoutRisk: number
  regimeContinuationProbability: number
  recommendedAction: MlAction
  reasons: readonly string[]
  warnings: readonly string[]
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function dataInsufficiencyReason(features: ShadowFeatures): string | null {
  if (features.candleCount < SHADOW_MIN_CANDLES) {
    return `Historique insuffisant : ${features.candleCount} bougie(s) fournies, minimum ${SHADOW_MIN_CANDLES}.`
  }
  if (features.indicators.volume === null) return 'Volume absent : données insuffisantes.'
  const required: Array<number | null> = [
    features.indicators.atr,
    features.indicators.adx,
    features.indicators.rsi,
    features.indicators.emaFast,
    features.indicators.emaSlow,
    features.indicators.ichimoku,
  ]
  const present = required.filter((v): v is number => v !== null).length
  if (present < SHADOW_MIN_AVAILABLE_INDICATORS) {
    return `Indicateurs insuffisants : ${present}/6 disponibles (minimum ${SHADOW_MIN_AVAILABLE_INDICATORS}).`
  }
  return null
}

function contradictionReason(features: ShadowFeatures): string | null {
  if (features.direction === 'long' && features.regime === 'bear') {
    return 'Données contradictoires : direction long mais régime bear.'
  }
  if (features.direction === 'short' && features.regime === 'bull') {
    return 'Données contradictoires : direction short mais régime bull.'
  }
  return null
}

function falseBreakoutRisk(features: ShadowFeatures): number {
  const { adx, breakout } = features.indicators
  if (breakout === true) {
    if (adx === null) return 0.55
    if (adx < 15) return 0.75
    if (adx < 25) return 0.55
    return 0.35
  }
  if (adx === null) return 0.25
  if (adx < 15) return 0.5
  return 0.25
}

function regimeContinuationProbability(features: ShadowFeatures): number {
  if (features.regime === 'unknown') return 0.15
  if (features.regime === 'transition') return 0.25
  if (features.regime === 'neutral') return 0.4
  const trendConfirmed = features.indicators.adx !== null && features.indicators.adx >= 25
  const base =
    features.regime === 'bull' || features.regime === 'bear' ? (trendConfirmed ? 0.7 : 0.5) : 0.4
  return clamp(base, 0, 1)
}

// Composantes de signal, chacune normalisée approximativement dans [-1, 1].
// Les composantes absentes (null) ne pèsent rien ; les seuils sont fixes, donc
// le score est déterministe. atr participe à la suffisance des données.
function indicatorComponents(
  features: ShadowFeatures,
  directionSign: number,
): Array<{ value: number; weight: number; present: boolean }> {
  const { indicators: ind } = features
  const regimeSignal =
    features.regime === 'bull' ? 0.8 : features.regime === 'bear' ? -0.8 : features.regime === 'transition' ? 0.1 : 0
  const selectorSignal = clamp((features.selectorScore - 50) / 50, -1, 1)
  const ema =
    ind.emaFast !== null && ind.emaSlow !== null
      ? ind.emaFast > ind.emaSlow
        ? 0.7
        : ind.emaFast < ind.emaSlow
          ? -0.7
          : 0
      : null
  const adx = ind.adx !== null ? (ind.adx >= 25 ? 0.4 * directionSign : ind.adx <= 15 ? -0.3 * directionSign : 0) : null
  const breakout =
    ind.breakout === true ? 0.5 * directionSign : ind.breakout === false ? 0 : null

  return [
    { value: directionSign, weight: 2, present: true },
    { value: regimeSignal, weight: 1.5, present: true },
    { value: selectorSignal, weight: 1, present: true },
    { value: ind.rsi !== null ? (ind.rsi - 50) / 50 : 0, weight: 0.8, present: ind.rsi !== null },
    { value: ema ?? 0, weight: 0.7, present: ema !== null },
    { value: adx ?? 0, weight: 0.5, present: adx !== null },
    { value: breakout ?? 0, weight: 0.4, present: breakout !== null },
  ]
}

function recommend(
  prediction: MlDirection,
  probability: number,
  confidence: number,
  falseBreakoutRisk: number,
  reasons: string[],
): MlAction {
  if (falseBreakoutRisk >= SHADOW_FALSE_BREAKOUT_HARD_RISK) {
    reasons.push('Risque de faux breakout élevé : pas de poursuite du mouvement.')
    return 'wait'
  }
  if (prediction === 'none') {
    reasons.push('Direction indéterminée : attente, pas de classement.')
    return 'wait'
  }
  if (confidence >= SHADOW_HIGH_CONFIDENCE && probability >= SHADOW_STRONG_PROBABILITY) {
    const action: MlAction = prediction === 'long' ? 'rank-up' : 'rank-down'
    reasons.push(
      `Signal ${prediction} fort (probabilité ${probability.toFixed(3)}, confiance ${confidence.toFixed(3)}).`,
    )
    return action
  }
  if (confidence >= SHADOW_WATCH_CONFIDENCE) {
    reasons.push('Signal directionnel modéré : surveillance sans classement.')
    return 'watch'
  }
  reasons.push('Confiance insuffisante pour classer : attente.')
  return 'wait'
}

function noTradeVerdict(reason: string, warnings: readonly string[] = []): ShadowVerdict {
  return {
    prediction: 'none',
    probability: 0,
    confidence: 0,
    uncertainty: 1,
    falseBreakoutRisk: 0,
    regimeContinuationProbability: 0,
    recommendedAction: 'no-trade',
    reasons: [reason],
    warnings,
  }
}

export function evaluateShadow(features: ShadowFeatures): ShadowVerdict {
  const insufficient = dataInsufficiencyReason(features)
  if (insufficient) return noTradeVerdict(insufficient)

  const contradictory = contradictionReason(features)
  if (contradictory) return noTradeVerdict(contradictory)

  const directionSign = features.direction === 'long' ? 1 : features.direction === 'short' ? -1 : 0
  const components = indicatorComponents(features, directionSign)
  const present = components.filter((c) => c.present)
  const totalWeight = present.reduce((sum, c) => sum + c.weight, 0)
  const weighted = present.reduce((sum, c) => sum + c.value * c.weight, 0)
  const signal = totalWeight > 0 ? clamp(weighted / totalWeight, -1, 1) : 0

  // Le shadow model « ombre » la direction déterministe : il la confirme ou
  // l'infirme via la probabilité, il ne la remplace jamais.
  const prediction: MlDirection = features.direction === 'none' ? 'none' : features.direction
  const probability =
    prediction === 'long'
      ? clamp(0.5 + 0.5 * signal, 0, 1)
      : prediction === 'short'
        ? clamp(0.5 - 0.5 * signal, 0, 1)
        : 0.5

  const aligned = present.filter((c) => c.value === 0 || Math.sign(c.value) === Math.sign(signal)).length
  const agreement = present.length > 0 ? aligned / present.length : 1
  const completeness = present.length / 7
  const confidence = clamp(0.3 + 0.15 * completeness + 0.45 * agreement, 0.1, 0.95)
  const uncertainty = clamp(1 - confidence, 0, 1)

  const reasons: string[] = []
  const warnings: string[] = []
  const recommendedAction = recommend(prediction, probability, confidence, falseBreakoutRisk(features), reasons)

  return {
    prediction,
    probability,
    confidence,
    uncertainty,
    falseBreakoutRisk: falseBreakoutRisk(features),
    regimeContinuationProbability: regimeContinuationProbability(features),
    recommendedAction,
    reasons,
    warnings,
  }
}
