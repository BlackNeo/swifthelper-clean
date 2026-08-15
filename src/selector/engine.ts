// Moteur de sélection dynamique (paper-only, déterministe).
// Pipeline : 30 paires → filtrage qualité/liquidité → indicateurs → régime →
// détection LONG/SHORT → scoring → risk gate → sélection dynamique →
// décision paper (paper-long / paper-short / no-trade).
// Le live reste bloqué : executionAllowed est toujours false et le kill-switch
// (actif par défaut) force NO_TRADE tant qu'il n'est pas explicitement relâché.

import { detectRegime } from '../sentinel/regime-detector'
import type { MarketRegime } from '../sentinel/types'
import { DEFAULT_CONFIG, PAIR_STRATEGY } from './constants'
import { computeIndicators, type IndicatorBundle } from './indicators'
import { buildEntryPlan, evaluateRiskGate } from './risk-gate'
import { scoreOpportunity } from './scoring'
import type {
  EngineConfig,
  EngineReport,
  PaperDecision,
  PaperDirection,
  ScoreBreakdown,
  UniverseItem,
} from './types'

const ZERO_BREAKDOWN: ScoreBreakdown = {
  trendQuality: 0,
  volatilityFit: 0,
  volumeHealth: 0,
  feeCoverage: 0,
  liquidity: 0,
  regimeAlignment: 0,
  total: 0,
}

function detectDirection(bundle: IndicatorBundle, regime: MarketRegime): PaperDirection {
  if (
    regime === 'bull' &&
    (bundle.breakoutBull || bundle.momentum > 0) &&
    bundle.emaAlignedBull &&
    bundle.plusDI > bundle.minusDI &&
    bundle.volumeConfirmed
  ) {
    return 'long'
  }
  if (
    regime === 'bear' &&
    (bundle.breakoutBear || bundle.momentum < 0) &&
    bundle.emaAlignedBear &&
    bundle.minusDI > bundle.plusDI &&
    bundle.volumeConfirmed
  ) {
    return 'short'
  }
  return 'none'
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function acceptanceReasons(
  direction: PaperDirection,
  regime: MarketRegime,
  bundle: IndicatorBundle,
  score: number,
  riskPct: number | null,
  minScore: number,
): string[] {
  const reasons: string[] = [`Régime ${regime} aligné avec la direction ${direction}.`]
  reasons.push(
    direction === 'long'
      ? 'EMA cohérentes haussières et +DI > -DI.'
      : 'EMA cohérentes baissières et -DI > +DI.',
  )
  reasons.push(
    bundle.breakoutBull || bundle.breakoutBear
      ? 'Breakout confirmé.'
      : 'Momentum directionnel confirmé.',
  )
  if (bundle.volumeConfirmed) reasons.push('Volume confirmé.')
  reasons.push(`Score ${score} / 100 (seuil ${minScore}).`)
  if (riskPct !== null) {
    reasons.push(
      `Stop-loss et take-profit définis avant l'entrée (risque ${(riskPct * 100).toFixed(2)}%).`,
    )
  }
  return reasons
}

function analyzeItem(item: UniverseItem, config: EngineConfig): PaperDecision {
  const candles = item.snapshot.candles
  const assessment = detectRegime(candles)
  const bundle = computeIndicators(candles, item.feeRate)
  const regime = assessment.regime

  if (!bundle.valid) {
    return {
      symbol: item.symbol,
      strategy: PAIR_STRATEGY,
      decision: 'no-trade',
      direction: 'none',
      regime,
      score: 0,
      scoreBreakdown: ZERO_BREAKDOWN,
      entryPlan: null,
      riskPct: null,
      reasons: [],
      rejectionReasons: ['données insuffisantes'],
      state: 'frozen',
      executionAllowed: false,
    }
  }

  const direction = detectDirection(bundle, regime)
  const scoreBreakdown = scoreOpportunity(bundle, direction, item.liquidity, regime)
  const closes = candles.map((candle) => candle.close)
  const entryPrice = closes[closes.length - 1]
  const entryPlan =
    direction !== 'none' ? buildEntryPlan(entryPrice, direction, bundle.atr, config) : null

  const gate = evaluateRiskGate({
    direction,
    regime,
    dataQuality: assessment.dataQuality,
    riskFlags: assessment.riskFlags,
    score: scoreBreakdown.total,
    feeCoverage: bundle.feeCoverage,
    liquidity: item.liquidity,
    entryPlan,
    config,
  })

  const decision: PaperDecision['decision'] = gate.passed
    ? direction === 'long'
      ? 'paper-long'
      : 'paper-short'
    : 'no-trade'
  const riskPct =
    entryPlan && entryPrice !== 0 ? round1(entryPlan.riskPerUnit / entryPrice) : null

  if (decision === 'no-trade') {
    return {
      symbol: item.symbol,
      strategy: PAIR_STRATEGY,
      decision,
      direction,
      regime,
      score: scoreBreakdown.total,
      scoreBreakdown,
      entryPlan,
      riskPct,
      reasons: [],
      rejectionReasons: gate.noTradeReasons,
      state: 'frozen',
      executionAllowed: false,
    }
  }

  return {
    symbol: item.symbol,
    strategy: PAIR_STRATEGY,
    decision,
    direction,
    regime,
    score: scoreBreakdown.total,
    scoreBreakdown,
    entryPlan,
    riskPct,
    reasons: acceptanceReasons(
      direction,
      regime,
      bundle,
      scoreBreakdown.total,
      riskPct,
      config.minScore,
    ),
    rejectionReasons: [],
    state: 'watch',
    executionAllowed: false,
  }
}

export function runEngine(
  universe: readonly UniverseItem[],
  overrides: Partial<EngineConfig> = {},
): EngineReport {
  const config: EngineConfig = { ...DEFAULT_CONFIG, ...overrides }
  const analyzed = universe.map((item) => analyzeItem(item, config))

  const tradable = analyzed
    .filter((decision) => decision.decision !== 'no-trade')
    .sort((left, right) => right.score - left.score)

  const cap = Math.max(1, Math.min(config.maxActive, config.hardMaxActive))
  const selectedCount = Math.min(tradable.length, cap)
  const selectedSymbols = new Set(tradable.slice(0, selectedCount).map((decision) => decision.symbol))

  const decisions: PaperDecision[] = analyzed.map((decision) => {
    if (decision.decision === 'no-trade') return decision
    if (selectedSymbols.has(decision.symbol)) {
      return { ...decision, state: 'active' as const }
    }
    return {
      ...decision,
      state: 'watch' as const,
      rejectionReasons: ['hors limite d’actifs actifs (sélection top N)'],
    }
  })

  return {
    decisions,
    selected: decisions.filter((decision) => decision.state === 'active'),
    watch: decisions.filter((decision) => decision.state === 'watch'),
    frozen: decisions.filter((decision) => decision.state === 'frozen'),
    summary: {
      scanned: decisions.length,
      selected: decisions.filter((decision) => decision.state === 'active').length,
      watch: decisions.filter((decision) => decision.state === 'watch').length,
      frozen: decisions.filter((decision) => decision.state === 'frozen').length,
      killSwitchActive: config.killSwitchActive,
    },
  }
}
