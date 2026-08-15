import { describe, expect, test } from 'bun:test'
import type { EntryPlan, PaperDecision } from '../src/selector/types'
import type { RiskAccountState, RiskConfig, RiskMarketContext } from '../src/risk/types'
import type { OhlcvCandle } from '../src/sentinel/types'
import { createVirtualAccount, DEFAULT_PAPER_CONFIG, type PaperConfig } from '../src/paper/config'
import {
  applyPartialClose,
  closePaperPosition,
  openPaperPosition,
  planPaperTrade,
  replayPosition,
} from '../src/paper/paper-engine'
import { markToMarket } from '../src/paper/mark-to-market'
import { simulateExit } from '../src/paper/exit-simulator'
import { simulateFill } from '../src/paper/fill-simulator'
import {
  computeDailyLossPct,
  computeDrawdownPct,
  computeFeeCost,
  computeGrossPnl,
  computeNetPnl,
  isMartingaleViolation,
} from '../src/paper/position-ledger'
import { deterministicId, deterministicPlanId } from '../src/paper/identifiers'

// --- Fixtures ---

const entryPlan: EntryPlan = {
  entryPrice: 100,
  stopLoss: 97,
  takeProfit: 105,
  riskPerUnit: 3,
  riskRewardRatio: 5 / 3,
  hasValidStopLoss: true,
  stopMode: 'atr',
  takeMode: 'atr',
}

function decision(overrides: Partial<PaperDecision> = {}): PaperDecision {
  return {
    symbol: 'BTC/USDT',
    strategy: 'trend-follow',
    decision: 'paper-long',
    direction: 'long',
    regime: 'bull',
    score: 72,
    scoreBreakdown: {
      trendQuality: 30,
      volatilityFit: 20,
      volumeHealth: 15,
      feeCoverage: 10,
      liquidity: 10,
      regimeAlignment: 5,
      total: 90,
    },
    entryPlan,
    riskPct: 0.02,
    reasons: [],
    rejectionReasons: [],
    state: 'active',
    executionAllowed: false,
    ...overrides,
  }
}

const accountState: RiskAccountState = {
  equity: 10000,
  currentDrawdownPct: 0.01,
  currentDailyLossPct: 0.01,
  emergencyBrake: 'released',
  candleIndex: 10,
  cooldownUntil: null,
}

const marketContext: RiskMarketContext = { feeRate: 0.001 }

const riskConfig: RiskConfig = {
  maxDrawdownPct: 0.1,
  maxDailyLossPct: 0.05,
  killSwitchActive: false,
  maxRiskPerTradePct: 0.02,
  leverageTiers: [{ tier: 1, maxLeverage: 5 }],
  slippageRate: 0.0005,
  emergencyBrakeTriggerPct: null,
}

const paperConfig: PaperConfig = {
  killSwitchActive: false,
  initialBalance: 10000,
  leverage: 2,
  cooldownCandles: 3,
  maxDrawdownPct: 0.1,
  maxDailyLossPct: 0.05,
}

const planTs = '2026-08-15T00:00:00.000Z'

function candle(overrides: Partial<OhlcvCandle> = {}): OhlcvCandle {
  return { timestamp: planTs, open: 100, high: 101, low: 99, close: 100, volume: 1000, ...overrides }
}

function plannedPlan() {
  const result = planPaperTrade(decision(), accountState, marketContext, riskConfig, paperConfig, planTs)
  return result.plan
}

// --- Plan ---

describe('Plan paper', () => {
  test('plan paper valide → paper-planned + Risk Engine paper-ok', () => {
    const result = planPaperTrade(decision(), accountState, marketContext, riskConfig, paperConfig, planTs)
    expect(result.plan.state).toBe('paper-planned')
    expect(result.riskDecision?.verdict).toBe('paper-ok')
    expect(result.events.some((event) => event.type === 'paper-plan-created')).toBe(true)
  })

  test('plan bloqué par le Risk Engine (drawdown)', () => {
    const result = planPaperTrade(
      decision(),
      { ...accountState, currentDrawdownPct: 0.1 },
      marketContext,
      riskConfig,
      paperConfig,
      planTs,
    )
    expect(result.plan.state).toBe('blocked')
    expect(result.riskDecision?.verdict).toBe('no-trade')
    expect(result.events.some((event) => event.type === 'paper-risk-blocked')).toBe(true)
  })

  test('plan bloqué par le kill-switch', () => {
    const result = planPaperTrade(
      decision(),
      accountState,
      marketContext,
      riskConfig,
      { ...paperConfig, killSwitchActive: true },
      planTs,
    )
    expect(result.plan.state).toBe('blocked')
    expect(result.events.some((event) => event.type === 'paper-kill-switch-blocked')).toBe(true)
  })

  test('SL obligatoire : plan rejeté', () => {
    const result = planPaperTrade(
      decision({ entryPlan: { ...entryPlan, hasValidStopLoss: false } }),
      accountState,
      marketContext,
      riskConfig,
      paperConfig,
      planTs,
    )
    expect(result.plan.state).toBe('rejected')
    expect(result.plan.reason).toContain('Stop-loss')
  })

  test('TP incohérent : plan rejeté', () => {
    const result = planPaperTrade(
      decision({ entryPlan: { ...entryPlan, takeProfit: 95 } }),
      accountState,
      marketContext,
      riskConfig,
      paperConfig,
      planTs,
    )
    expect(result.plan.state).toBe('rejected')
    expect(result.plan.reason).toContain('Take-profit')
  })

  test('configuration pending (solde initial null) → blocked', () => {
    const result = planPaperTrade(
      decision(),
      accountState,
      marketContext,
      riskConfig,
      { ...paperConfig, initialBalance: null },
      planTs,
    )
    expect(result.plan.state).toBe('blocked')
    expect(result.plan.reason).toContain('initialBalance')
  })

  test('cooldown : Risk Engine veto cooldown-active → blocked', () => {
    const result = planPaperTrade(
      decision(),
      { ...accountState, candleIndex: 5, cooldownUntil: 10 },
      marketContext,
      riskConfig,
      paperConfig,
      planTs,
    )
    expect(result.plan.state).toBe('blocked')
    expect(result.riskDecision?.vetoes).toContain('cooldown-active')
  })
})

// --- Ouverture et mark-to-market ---

describe('Ouverture virtuelle et mark-to-market', () => {
  test('ouverture virtuelle avec slippage simulé', () => {
    const plan = plannedPlan()
    const account = createVirtualAccount(10000)
    const open = openPaperPosition(plan, candle(), marketContext, riskConfig, paperConfig, account)
    expect(open.position?.state).toBe('paper-open')
    expect(open.position?.fillPrice).toBeCloseTo(100 * 1.0005, 5)
    expect(open.position?.fees.entry).not.toBeNull()
    expect(open.events.some((event) => event.type === 'paper-position-opened')).toBe(true)
  })

  test('mark-to-market déterministe', () => {
    const plan = plannedPlan()
    const open = openPaperPosition(plan, candle(), marketContext, riskConfig, paperConfig, createVirtualAccount(10000))
    const marked = markToMarket(open.position!, candle({ close: 102 }))
    expect(marked.unrealizedPnl).toBeGreaterThan(0)
    expect(marked.lastMarkPrice).toBe(102)
  })
})

// --- Sorties ---

describe('Sorties simulées', () => {
  const openPos = () => {
    const plan = plannedPlan()
    return openPaperPosition(plan, candle(), marketContext, riskConfig, paperConfig, createVirtualAccount(10000)).position!
  }

  test('SL simulé (long) avec priorité SL avant TP sur la même bougie', () => {
    const pos = openPos()
    const exit = simulateExit(pos, candle({ high: 106, low: 96 }), { signalInvalidated: false, regimeChanged: false })
    expect(exit.exitReason).toBe('stop-loss')
    expect(exit.priority).toBe('sl')
  })

  test('TP simulé (long)', () => {
    const pos = openPos()
    const exit = simulateExit(pos, candle({ high: 106, low: 99 }), { signalInvalidated: false, regimeChanged: false })
    expect(exit.exitReason).toBe('take-profit')
  })

  test('sortie sur invalidation du signal', () => {
    const pos = openPos()
    const exit = simulateExit(pos, candle({ high: 101, low: 99 }), { signalInvalidated: true, regimeChanged: false })
    expect(exit.exitReason).toBe('signal-invalidation')
  })

  test('sortie sur changement de régime', () => {
    const pos = openPos()
    const exit = simulateExit(pos, candle({ high: 101, low: 99 }), { signalInvalidated: false, regimeChanged: true })
    expect(exit.exitReason).toBe('regime-change')
  })

  test('clôture sur SL met à jour la position et le compte', () => {
    const pos = openPos()
    const account = createVirtualAccount(10000)
    const exit = simulateExit(pos, candle({ high: 106, low: 96 }), { signalInvalidated: false, regimeChanged: false })
    const closed = closePaperPosition(pos, exit, candle({ high: 106, low: 96 }), marketContext, riskConfig, account)
    expect(closed.position.state).toBe('paper-closed')
    expect(closed.position.exitReason).toBe('stop-loss')
    expect(closed.position.netPnl).not.toBeNull()
    expect(closed.events.some((event) => event.type === 'paper-stop-triggered')).toBe(true)
    expect(closed.events.some((event) => event.type === 'paper-position-closed')).toBe(true)
  })

  test('sortie partielle', () => {
    const pos = openPos()
    const partial = applyPartialClose(pos, candle({ close: 103 }), 0.5, marketContext, riskConfig, createVirtualAccount(10000))
    expect(partial.position.state).toBe('paper-partially-closed')
    expect(partial.position.quantity).toBeCloseTo(pos.quantity / 2, 5)
  })
})

// --- Ledger ---

describe('Ledger virtuel', () => {
  test('frais théoriques', () => {
    expect(computeFeeCost(10000, 0.001)).toBeCloseTo(10, 5)
    expect(computeFeeCost(10000, null)).toBe(0)
  })

  test('slippage théorique : appliqué uniquement si validé', () => {
    const fill = simulateFill('long', 100, 0.0005)
    expect(fill.fillPrice).toBeCloseTo(100.05, 5)
    expect(fill.blocked).toBe(false)
    expect(simulateFill('long', 100, null).blocked).toBe(true)
  })

  test('PnL brut et net', () => {
    const gross = computeGrossPnl('long', 100, 105, 2)
    expect(gross).toBeCloseTo(10, 5)
    expect(computeNetPnl(gross, 1, 0.5)).toBeCloseTo(8.5, 5)
  })

  test('drawdown', () => {
    expect(computeDrawdownPct(90, 100)).toBeCloseTo(0.1, 5)
    expect(computeDrawdownPct(null, 100)).toBeNull()
  })

  test('perte journalière', () => {
    expect(computeDailyLossPct(10000, 9500)).toBeCloseTo(0.05, 5)
    expect(computeDailyLossPct(10000, 10200)).toBe(0)
  })
})

// --- Déterminisme, idempotence, look-ahead, martingale ---

describe('Déterminisme et garde-fous', () => {
  test('identifiants déterministes', () => {
    const a = deterministicPlanId('BTC/USDT', 'long', 'trend-follow', planTs)
    const b = deterministicPlanId('BTC/USDT', 'long', 'trend-follow', planTs)
    expect(a).toBe(b)
    expect(deterministicId(['x', 1])).toBe(deterministicId(['x', 1]))
  })

  test('idempotence : mêmes entrées → même plan', () => {
    const a = planPaperTrade(decision(), accountState, marketContext, riskConfig, paperConfig, planTs)
    const b = planPaperTrade(decision(), accountState, marketContext, riskConfig, paperConfig, planTs)
    expect(a.plan.id).toBe(b.plan.id)
    expect(a).toEqual(b)
  })

  test('replay identique (déterminisme)', () => {
    const plan = plannedPlan()
    const candles = [
      candle({ timestamp: '2026-08-15T00:00:00.000Z', open: 100, high: 101, low: 99, close: 100 }),
      candle({ timestamp: '2026-08-15T00:01:00.000Z', open: 100, high: 102, low: 99, close: 101 }),
      candle({ timestamp: '2026-08-15T00:02:00.000Z', open: 101, high: 106, low: 99, close: 105 }),
    ]
    const r1 = replayPosition(plan, candles, marketContext, riskConfig, paperConfig, createVirtualAccount(10000))
    const r2 = replayPosition(plan, candles, marketContext, riskConfig, paperConfig, createVirtualAccount(10000))
    expect(r1).toEqual(r2)
  })

  test('absence de look-ahead : une bougie future ne change pas la sortie', () => {
    const plan = plannedPlan()
    const base = [
      candle({ timestamp: '2026-08-15T00:00:00.000Z' }),
      candle({ timestamp: '2026-08-15T00:01:00.000Z', high: 106, low: 96 }), // SL touché ici
    ]
    const extended = [
      ...base,
      candle({ timestamp: '2026-08-15T00:02:00.000Z', high: 200, low: 1 }), // future extrême
    ]
    const rBase = replayPosition(plan, base, marketContext, riskConfig, paperConfig, createVirtualAccount(10000))
    const rExt = replayPosition(plan, extended, marketContext, riskConfig, paperConfig, createVirtualAccount(10000))
    expect(rExt.position?.closedAt).toBe(rBase.position?.closedAt)
    expect(rExt.position).toEqual(rBase.position)
  })

  test('martingale interdit', () => {
    expect(isMartingaleViolation(100, -50, 200)).toBe(true)
    expect(isMartingaleViolation(100, -50, 100)).toBe(false)
    expect(isMartingaleViolation(100, 50, 200)).toBe(false)
    expect(isMartingaleViolation(null, null, 200)).toBe(false)
  })

  test('martingale bloqué à l’ouverture après une perte', () => {
    const plan = plannedPlan()
    const open = openPaperPosition(plan, candle(), marketContext, riskConfig, paperConfig, createVirtualAccount(10000), {
      size: plan.quantity! / 2,
      netPnl: -10,
    })
    expect(open.position).toBeNull()
    expect(open.blockedReason).toContain('Martingale')
  })
})

// --- executionAllowed et absence d'ordre/réseau ---

describe('Garde-fous invariants', () => {
  test('executionAllowed === false sur toutes les sorties', () => {
    const plan = plannedPlan()
    const open = openPaperPosition(plan, candle(), marketContext, riskConfig, paperConfig, createVirtualAccount(10000))
    const position = open.position!
    const exit = simulateExit(position, candle({ high: 106, low: 96 }), { signalInvalidated: false, regimeChanged: false })
    const closed = closePaperPosition(position, exit, candle(), marketContext, riskConfig, open.account)

    expect(plan.executionAllowed).toBe(false)
    expect(position.executionAllowed).toBe(false)
    expect(closed.position.executionAllowed).toBe(false)
    for (const event of closed.events) {
      expect(event.executionAllowed).toBe(false)
    }
  })

  test('absence d’ordre réel et d’appel réseau dans src/paper', async () => {
    const files = [
      'src/paper/types.ts',
      'src/paper/config.ts',
      'src/paper/identifiers.ts',
      'src/paper/fill-simulator.ts',
      'src/paper/position-ledger.ts',
      'src/paper/mark-to-market.ts',
      'src/paper/exit-simulator.ts',
      'src/paper/paper-engine.ts',
      'src/paper/paper-events.ts',
    ]
    const forbiddenNetwork = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|setInterval|setTimeout)\s*\(/g
    const forbiddenOrder = /\b(placeOrder|createOrder|submitOrder|newOrder|sendOrder|cancelOrder|modifyOrder)\s*\(/i
    const nodeImport = /from\s+['"]node:/

    for (const file of files) {
      const source = await Bun.file(file).text()
      expect(source).not.toMatch(forbiddenNetwork)
      expect(source).not.toMatch(forbiddenOrder)
      expect(source).not.toMatch(nodeImport)
    }
  })
})
