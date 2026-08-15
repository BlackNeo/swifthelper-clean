// Moteur de sélection — constantes de fondation (paper-only).
//
// Ces valeurs sont des défauts TRANSPARENTS, déterministes et non propriétaires.
// Elles restent « à valider » : aucun paramètre de trading réel ni aucune formule
// secrète n'est embarqué. Aucun secret, aucune clé, aucune donnée sensible.

import type { EngineConfig } from './types'

// --- Périodes d'indicateurs ---
export const EMA_FAST = 10
export const EMA_MID = 21
export const EMA_SLOW = 50
export const DI_PERIOD = 14
export const ATR_PERIOD = 14
export const MOMENTUM_PERIOD = 10
export const BREAKOUT_LOOKBACK = 20
export const VOLUME_MA_PERIOD = 20
export const VOLUME_CONFIRM_RATIO = 1.2

// Nombre minimal de bougies pour un signal directionnel fiable.
export const SELECTOR_MIN_CANDLES = 21

// --- Pondérations du score composite (somme = 100) ---
export const WEIGHT_TREND_QUALITY = 30
export const WEIGHT_VOLATILITY_FIT = 20
export const WEIGHT_VOLUME_HEALTH = 15
export const WEIGHT_FEE_COVERAGE = 20
export const WEIGHT_LIQUIDITY = 10
export const WEIGHT_REGIME_ALIGNMENT = 5

// --- Seuils ---
export const MIN_ATR_PCT = 0.003
export const FEE_COVERAGE_MIN = 2.0
export const FEE_COVERAGE_TARGET = 4.0
export const MIN_LIQUIDITY = 0.3
export const ADX_STRONG = 25

export const PAIR_STRATEGY: 'trend-follow' = 'trend-follow'

// --- Configuration par défaut ---
// killSwitchActive est à true par défaut : le moteur refuse toute sélection tant
// que l'opérateur ne l'a pas explicitement désactivé (toujours en paper-only).
export const DEFAULT_CONFIG: EngineConfig = {
  minScore: 40,
  minActive: 2,
  maxActive: 6,
  hardMaxActive: 8,
  killSwitchActive: true,
  maxDrawdownPct: 0.1,
  maxDailyLossPct: 0.05,
  currentDrawdownPct: 0,
  currentDailyLossPct: 0,
  slAtrMult: 1.5,
  tpMode: 'atr',
  tpAtrMult: 2.5,
  tpRiskReward: 2,
  breakEvenTriggerR: 1,
  trailingEnabled: true,
  trailAtrMult: 1.5,
  partialTakeEnabled: true,
  partialTakeFraction: 0.5,
  cooldownCandles: 3,
}
