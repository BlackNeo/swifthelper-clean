// Sprint 15 — Phase 3 : reproductibilité du pipeline complet.
// Sentinel → Selector → Risk → Paper → ML shadow → authority gate, exécuté
// deux fois à entrées strictement identiques : sorties identiques à chaque
// étage. Fixtures locales, synthétiques, à timestamps fixes. Aucune écriture,
// aucun réseau, aucune horloge, aucun aléa. Les configurations de test sont
// locales : aucun flag global ni constante source n'est modifié.

import { describe, expect, test } from 'bun:test'
import { analyzeMarket } from '../src/sentinel/analyze'
import { runEngine } from '../src/selector/engine'
import { computeIndicators, type IndicatorBundle } from '../src/selector/indicators'
import type { UniverseItem } from '../src/selector/types'
import { evaluateRisk } from '../src/risk/engine'
import type {
  RiskAccountState,
  RiskConfig,
  RiskDecision,
  RiskMarketContext,
} from '../src/risk/types'
import {
  openPaperPosition,
  planPaperTrade,
  replayPosition,
} from '../src/paper/paper-engine'
import {
  DEFAULT_PAPER_CONFIG,
  createVirtualAccount,
  type PaperConfig,
} from '../src/paper/config'
import { markToMarket } from '../src/paper/mark-to-market'
import { runMlEngine } from '../src/ml/ml-engine'
import type { MlIndicatorFeatures, MlInput, MlOutput } from '../src/ml/types'
import type {
  MarketAnalysis,
  MarketSnapshot,
  OhlcvCandle,
  SnapshotSource,
} from '../src/sentinel/types'

const TS = '2026-08-01T00:00:00.000Z'

// --- Fixtures locales (45 bougies, volume confirmé sur la dernière bougie) ---
function makeCandles(closes: number[]): OhlcvCandle[] {
  return closes.map((close, index) => {
    const open = index === 0 ? close : closes[index - 1]
    const high = Math.max(open, close) * 1.005
    const low = Math.min(open, close) * 0.995
    return {
      timestamp: new Date(Date.UTC(2026, 7, 1, 0, index)).toISOString(),
      open,
      high,
      low,
      close,
      volume: index === closes.length - 1 ? 300 : 100,
    }
  })
}

const risingCloses = Array.from({ length: 45 }, (_, i) => 100 + i * 1.4)
const candles = makeCandles(risingCloses)

const snapshot: MarketSnapshot = {
  id: 'replay-snapshot',
  symbol: 'SYN-ALPHA',
  source: 'fixture',
  capturedAt: TS,
  timeframe: '1h',
  candles,
}

const item: UniverseItem = {
  symbol: 'SYN-ALPHA',
  snapshot,
  liquidity: 0.8,
  feeRate: 0.001,
}

// --- Configurations de test locales (aucun flag global modifié) ---
const riskConfig: RiskConfig = {
  maxDrawdownPct: 0.1,
  maxDailyLossPct: 0.05,
  killSwitchActive: false,
  maxRiskPerTradePct: 0.01,
  leverageTiers: [{ tier: 1, maxLeverage: 2 }],
  slippageRate: 0.001,
  emergencyBrakeTriggerPct: 0.05,
}

const paperConfig: PaperConfig = {
  ...DEFAULT_PAPER_CONFIG,
  killSwitchActive: false,
  initialBalance: 10000,
}

const accountState: RiskAccountState = {
  equity: 10000,
  currentDrawdownPct: 0,
  currentDailyLossPct: 0,
  emergencyBrake: 'released',
  candleIndex: 0,
  cooldownUntil: null,
}

const marketContext: RiskMarketContext = { feeRate: 0.001 }

// --- Bougies de replay (après l'ouverture) : ni SL ni TP touchés ---
const openCandle: OhlcvCandle = {
  timestamp: '2026-08-01T01:00:00.000Z',
  open: 161.6,
  high: 162,
  low: 161,
  close: 161.6,
  volume: 300,
}

const neutralCandle: OhlcvCandle = {
  timestamp: '2026-08-01T02:00:00.000Z',
  open: 161.6,
  high: 162.2,
  low: 161.2,
  close: 161.8,
  volume: 300,
}

const futureCandle: OhlcvCandle = {
  timestamp: '2026-08-01T03:00:00.000Z',
  open: 165,
  high: 166,
  low: 163,
  close: 165.5,
  volume: 300,
}

function mlIndicators(bundle: IndicatorBundle): MlIndicatorFeatures {
  const last = candles[candles.length - 1]
  return {
    volume: last.volume,
    atr: bundle.atr,
    adx: bundle.adx,
    rsi: null,
    emaFast: bundle.emaFast,
    emaSlow: bundle.emaSlow,
    ichimoku: null,
    breakout: bundle.breakoutBull ? true : bundle.breakoutBear ? true : false,
    liquidity: item.liquidity,
    feeRate: item.feeRate,
    slippageRate: null,
  }
}

function buildMlInput(
  analysis: MarketAnalysis,
  decisionScore: number,
  riskDecision: RiskDecision,
): MlInput {
  return {
    mode: 'shadow',
    symbol: snapshot.symbol,
    snapshot,
    regime: analysis.regime,
    direction: analysis.direction,
    selectorScore: decisionScore,
    riskVerdict: riskDecision.verdict,
    paperDecision: riskDecision.verdict === 'paper-ok' ? 'paper-long' : 'no-trade',
    simulatedPnl: null,
    drawdownPct: null,
    indicators: mlIndicators(computeIndicators(candles, item.feeRate)),
    featureVersion: 'features-v0.1',
    controlledTimestamp: TS,
  }
}

function executePipeline() {
  const analysis = analyzeMarket(snapshot)
  const report = runEngine([item], { killSwitchActive: false })
  const decision = report.selected[0]
  const riskDecision = evaluateRisk(decision, accountState, marketContext, riskConfig)
  const planResult = planPaperTrade(decision, accountState, marketContext, riskConfig, paperConfig, TS)
  const replay = replayPosition(
    planResult.plan,
    [openCandle, neutralCandle],
    marketContext,
    riskConfig,
    paperConfig,
    createVirtualAccount(10000),
  )
  const mlInput = buildMlInput(analysis, decision.score, riskDecision)
  const mlOutput = runMlEngine(mlInput)
  return { analysis, decision, riskDecision, plan: planResult.plan, planEvents: planResult.events, replay, mlInput, mlOutput }
}

describe('Pipeline complet — exécution', () => {
  test('chaque étage produit une sortie et executionAllowed reste false partout', () => {
    const { analysis, decision, riskDecision, plan, replay, mlOutput } = executePipeline()

    // Sentinel
    expect(analysis.regime).toBe('bull')
    expect(analysis.direction).toBe('long')
    expect(analysis.executionAllowed).toBe(false)

    // Selector
    expect(decision.decision).toBe('paper-long')
    expect(decision.entryPlan).not.toBeNull()
    expect(decision.executionAllowed).toBe(false)

    // Risk
    expect(riskDecision.verdict).toBe('paper-ok')
    expect(riskDecision.vetoes).toEqual([])
    expect(riskDecision.executionAllowed).toBe(false)

    // Paper
    expect(plan.state).toBe('paper-planned')
    expect(plan.executionAllowed).toBe(false)
    expect(replay.position?.state).toBe('paper-open')
    expect(replay.position?.executionAllowed).toBe(false)
    for (const event of replay.events) {
      expect(event.executionAllowed).toBe(false)
      expect(event.reason).not.toContain('@')
    }

    // ML shadow + authority gate
    expect(mlOutput.mode).toBe('shadow')
    expect(mlOutput.executionAllowed).toBe(false)
    expect(mlOutput.authorityOutcome.executionAllowed).toBe(false)
  })

  test('déterminisme : deux exécutions à entrées identiques → sorties identiques', () => {
    const run1 = executePipeline()
    const run2 = executePipeline()
    expect(JSON.stringify(run1)).toBe(JSON.stringify(run2))
  })

  test('probabilités et confiance ML bornées dans [0, 1]', () => {
    const { mlOutput } = executePipeline()
    for (const value of [
      mlOutput.probability,
      mlOutput.confidence,
      mlOutput.uncertainty,
      mlOutput.falseBreakoutRisk,
      mlOutput.regimeContinuationProbability,
    ]) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })

  test('les événements paper du replay restent sans donnée sensible', () => {
    const { replay } = executePipeline()
    for (const event of replay.events) {
      expect(event.reason).not.toMatch(/[^\s@]+@[^\s@]+\.[^\s@]+/)
      expect(event.reason).not.toMatch(/(secret|token|password|credential)/i)
    }
  })
})

describe('Pipeline complet — kill-switch souverain', () => {
  test('kill-switch par défaut → Selector NO_TRADE', () => {
    const report = runEngine([item])
    expect(report.summary.killSwitchActive).toBe(true)
    expect(report.selected).toHaveLength(0)
    for (const decision of report.decisions) {
      expect(decision.decision).toBe('no-trade')
      expect(decision.state).toBe('frozen')
    }
  })

  test('kill-switch actif → Risk no-trade puis Paper bloqué', () => {
    const decision = runEngine([item], { killSwitchActive: false }).selected[0]
    const blockedRisk: RiskConfig = { ...riskConfig, killSwitchActive: true }
    const riskDecision = evaluateRisk(decision, accountState, marketContext, blockedRisk)
    expect(riskDecision.verdict).toBe('no-trade')
    expect(riskDecision.vetoes).toContain('kill-switch-active')

    const result = planPaperTrade(decision, accountState, marketContext, blockedRisk, paperConfig, TS)
    expect(result.plan.state).toBe('blocked')
    expect(result.events.map((event) => event.type)).toEqual(['paper-kill-switch-blocked'])
  })
})

describe('Pipeline complet — veto de risque', () => {
  test('risque par trade non validé → no-trade puis paper-risk-blocked', () => {
    const decision = runEngine([item], { killSwitchActive: false }).selected[0]
    const pendingRisk: RiskConfig = { ...riskConfig, maxRiskPerTradePct: null }
    const riskDecision = evaluateRisk(decision, accountState, marketContext, pendingRisk)
    expect(riskDecision.verdict).toBe('no-trade')
    expect(riskDecision.vetoes).toContain('risk-per-trade-not-validated')

    const result = planPaperTrade(decision, accountState, marketContext, pendingRisk, paperConfig, TS)
    expect(result.plan.state).toBe('blocked')
    expect(result.events.map((event) => event.type)).toEqual(['paper-risk-blocked'])
  })
})

describe('Pipeline complet — aucune donnée live', () => {
  test('snapshot source live → rejet au ML shadow (live-data)', () => {
    const { mlInput } = executePipeline()
    const liveInput: MlInput = {
      ...mlInput,
      snapshot: { ...snapshot, source: 'live' as SnapshotSource },
    }
    const output: MlOutput = runMlEngine(liveInput)
    expect(output.mode).toBe('shadow')
    expect(output.prediction).toBe('none')
    expect(output.recommendedAction).toBe('no-trade')
    expect(output.reasons.some((reason) => reason.includes('live-data'))).toBe(true)
    expect(output.executionAllowed).toBe(false)
  })
})

describe('Pipeline complet — absence de look-ahead', () => {
  test('mark-to-market valorise la bougie courante uniquement', () => {
    const { plan } = executePipeline()
    const opened = openPaperPosition(
      plan,
      openCandle,
      marketContext,
      riskConfig,
      paperConfig,
      createVirtualAccount(10000),
    )
    expect(opened.position).not.toBeNull()

    const marked = markToMarket(opened.position!, neutralCandle)
    expect(marked.lastMarkPrice).toBe(neutralCandle.close)

    // La bougie ultérieure n'a aucun effet tant qu'elle n'est pas fournie.
    expect(marked.lastMarkPrice).not.toBe(futureCandle.close)
  })

  test('le replay utilise uniquement les bougies déjà fournies', () => {
    const { plan } = executePipeline()
    const shortReplay = replayPosition(
      plan,
      [openCandle, neutralCandle],
      marketContext,
      riskConfig,
      paperConfig,
      createVirtualAccount(10000),
    )
    expect(shortReplay.position?.lastMarkPrice).toBe(neutralCandle.close)
    expect(shortReplay.position?.closedAt).toBeNull()
  })
})
