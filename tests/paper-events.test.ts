// Sprint 15 — Phase 3 : tests de robustesse des événements paper.
// createPaperEvent / appendPaperEvent sont purs : local, déterministe, sans
// écriture, sans réseau et sans horloge. Les événements issus de la simulation
// sont vérifiés via le Paper Engine (configs de test locales uniquement).

import { describe, expect, test } from 'bun:test'
import {
  appendPaperEvent,
  createPaperEvent,
  paperEventTypes,
  validatePaperEventInput,
  type PaperEvent,
  type PaperEventType,
} from '../src/paper/paper-events'
import {
  DEFAULT_PAPER_CONFIG,
  createVirtualAccount,
  type PaperConfig,
} from '../src/paper/config'
import {
  openPaperPosition,
  planPaperTrade,
  replayPosition,
} from '../src/paper/paper-engine'
import type { PaperDecision } from '../src/selector/types'
import type {
  RiskAccountState,
  RiskConfig,
  RiskMarketContext,
} from '../src/risk/types'
import type { OhlcvCandle } from '../src/sentinel/types'

const TS = '2026-08-01T00:00:00.000Z'

// Sprint 16 : createPaperEvent retourne null sur entrée runtime invalide.
// Les chemins valides passent par ce helper qui exige un événement non null.
function validEvent(
  type: PaperEventType,
  positionId: string | null,
  occurredAt: string,
  reason: string,
): PaperEvent {
  const event = createPaperEvent(type, positionId, occurredAt, reason)
  expect(event).not.toBeNull()
  return event as PaperEvent
}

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

function paperDecision(overrides: Partial<PaperDecision> = {}): PaperDecision {
  return {
    symbol: 'SYN-ALPHA',
    strategy: 'trend-follow',
    decision: 'paper-long',
    direction: 'long',
    regime: 'bull',
    score: 60,
    scoreBreakdown: {
      trendQuality: 10,
      volatilityFit: 10,
      volumeHealth: 10,
      feeCoverage: 10,
      liquidity: 10,
      regimeAlignment: 10,
      total: 60,
    },
    entryPlan: {
      entryPrice: 100,
      stopLoss: 97,
      takeProfit: 106,
      riskPerUnit: 3,
      riskRewardRatio: 2,
      hasValidStopLoss: true,
      stopMode: 'atr',
      takeMode: 'atr',
    },
    riskPct: 0.01,
    reasons: [],
    rejectionReasons: [],
    state: 'active',
    executionAllowed: false,
    ...overrides,
  }
}

function candle(close: number, high: number, low: number, timestamp: string): OhlcvCandle {
  return { timestamp, open: close, high, low, close, volume: 100 }
}

const openCandle = candle(100, 100.4, 99.6, '2026-08-01T01:00:00.000Z')
const neutralCandle = candle(100.5, 100.8, 99.8, '2026-08-01T02:00:00.000Z')
const stopCandle = candle(96.8, 99.2, 96.5, '2026-08-01T02:00:00.000Z')
const profitCandle = candle(106.5, 106.8, 102.6, '2026-08-01T02:00:00.000Z')

describe('Événements paper — création pure', () => {
  test('les 9 kinds autorisés sont journalisables avec leur type exact', () => {
    expect(paperEventTypes).toEqual([
      'paper-plan-created',
      'paper-plan-rejected',
      'paper-position-opened',
      'paper-position-updated',
      'paper-position-closed',
      'paper-stop-triggered',
      'paper-take-profit-triggered',
      'paper-risk-blocked',
      'paper-kill-switch-blocked',
    ])
    for (const type of paperEventTypes) {
      const event = validEvent(type, 'pos-1', TS, 'Raison.')
      expect(event.type).toBe(type)
      expect(event.executionAllowed).toBe(false)
    }
  })

  test('déterminisme : mêmes entrées → même identifiant', () => {
    const first = validEvent('paper-plan-created', 'pos-1', TS, 'Plan validé.')
    const second = validEvent('paper-plan-created', 'pos-1', TS, 'Plan validé.')
    expect(first.id).toBe(second.id)
  })

  test('événements distincts → identifiants distincts', () => {
    const a = validEvent('paper-plan-created', 'pos-1', TS, 'Raison.')
    const b = validEvent('paper-plan-created', 'pos-2', TS, 'Raison.')
    const c = validEvent('paper-plan-rejected', 'pos-1', TS, 'Raison.')
    expect(a.id).not.toBe(b.id)
    expect(a.id).not.toBe(c.id)
  })

  test('raison sensible → remplacée par reason-sanitized', () => {
    const event = validEvent('paper-plan-rejected', 'pos-1', TS, 'contact@example.com')
    expect(event.reason).toBe('reason-sanitized')
  })

  test('raison contenant un mot sensible (token/secret) → sanitized', () => {
    const event = validEvent('paper-plan-rejected', 'pos-1', TS, 'un token secret est présent')
    expect(event.reason).toBe('reason-sanitized')
  })

  test('raison normale conservée', () => {
    const event = validEvent('paper-position-closed', 'pos-1', TS, 'Sortie simulée.')
    expect(event.reason).toBe('Sortie simulée.')
  })

  test('positionId null accepté', () => {
    const event = validEvent('paper-plan-created', null, TS, 'Plan.')
    expect(event.positionId).toBeNull()
    expect(event.executionAllowed).toBe(false)
  })

  test('un événement ne porte aucun champ sensible', () => {
    const event = validEvent('paper-risk-blocked', 'pos-1', TS, 'contact@example.com')
    expect(Object.keys(event).sort()).toEqual([
      'executionAllowed',
      'id',
      'occurredAt',
      'positionId',
      'reason',
      'type',
    ])
    expect(event.reason).not.toContain('@')
  })

  test('appendPaperEvent : append-only, immutabilité du journal initial', () => {
    const first = validEvent('paper-plan-created', 'pos-1', TS, 'Plan.')
    const second = validEvent('paper-position-opened', 'pos-1', TS, 'Ouverte.')
    const log: PaperEvent[] = [first]

    const next = appendPaperEvent(log, second)
    expect(next).toHaveLength(2)
    expect(log).toHaveLength(1)
    expect(next[0]).toBe(first)
    expect(next).not.toBe(log)
  })
})

describe('Événements paper — issus de la simulation', () => {
  test('plan validé → paper-plan-created', () => {
    const result = planPaperTrade(paperDecision(), accountState, marketContext, riskConfig, paperConfig, TS)
    expect(result.plan.state).toBe('paper-planned')
    expect(result.events.map((event) => event.type)).toEqual(['paper-plan-created'])
  })

  test('kill-switch actif → paper-kill-switch-blocked', () => {
    const blockedConfig: PaperConfig = { ...paperConfig, killSwitchActive: true }
    const result = planPaperTrade(paperDecision(), accountState, marketContext, riskConfig, blockedConfig, TS)
    expect(result.plan.state).toBe('blocked')
    expect(result.events.map((event) => event.type)).toEqual(['paper-kill-switch-blocked'])
  })

  test('risque non validé → paper-risk-blocked', () => {
    const pendingRisk: RiskConfig = { ...riskConfig, maxRiskPerTradePct: null }
    const result = planPaperTrade(paperDecision(), accountState, marketContext, pendingRisk, paperConfig, TS)
    expect(result.plan.state).toBe('blocked')
    expect(result.events.map((event) => event.type)).toEqual(['paper-risk-blocked'])
  })

  test('plan incomplet → paper-plan-rejected', () => {
    const incomplete = paperDecision({ entryPlan: null, direction: 'none', decision: 'no-trade' })
    const result = planPaperTrade(incomplete, accountState, marketContext, riskConfig, paperConfig, TS)
    expect(result.plan.state).toBe('rejected')
    expect(result.events.map((event) => event.type)).toEqual(['paper-plan-rejected'])
  })

  test('ouverture virtuelle → paper-position-opened', () => {
    const planned = planPaperTrade(paperDecision(), accountState, marketContext, riskConfig, paperConfig, TS)
    const opened = openPaperPosition(
      planned.plan,
      openCandle,
      marketContext,
      riskConfig,
      paperConfig,
      createVirtualAccount(10000),
    )
    expect(opened.position?.state).toBe('paper-open')
    expect(opened.events.map((event) => event.type)).toEqual(['paper-position-opened'])
  })

  test('mark-to-market → paper-position-updated', () => {
    const planned = planPaperTrade(paperDecision(), accountState, marketContext, riskConfig, paperConfig, TS)
    const replay = replayPosition(
      planned.plan,
      [openCandle, neutralCandle],
      marketContext,
      riskConfig,
      paperConfig,
      createVirtualAccount(10000),
    )
    expect(replay.position?.state).toBe('paper-open')
    expect(replay.events.map((event) => event.type)).toContain('paper-position-updated')
  })

  test('stop-loss touché → paper-stop-triggered + paper-position-closed', () => {
    const planned = planPaperTrade(paperDecision(), accountState, marketContext, riskConfig, paperConfig, TS)
    const replay = replayPosition(
      planned.plan,
      [openCandle, stopCandle],
      marketContext,
      riskConfig,
      paperConfig,
      createVirtualAccount(10000),
    )
    expect(replay.position?.state).toBe('paper-closed')
    expect(replay.position?.exitReason).toBe('stop-loss')
    expect(replay.events.map((event) => event.type)).toContain('paper-stop-triggered')
    expect(replay.events.map((event) => event.type)).toContain('paper-position-closed')
  })

  test('take-profit touché → paper-take-profit-triggered + paper-position-closed', () => {
    const planned = planPaperTrade(paperDecision(), accountState, marketContext, riskConfig, paperConfig, TS)
    const replay = replayPosition(
      planned.plan,
      [openCandle, profitCandle],
      marketContext,
      riskConfig,
      paperConfig,
      createVirtualAccount(10000),
    )
    expect(replay.position?.state).toBe('paper-closed')
    expect(replay.position?.exitReason).toBe('take-profit')
    expect(replay.events.map((event) => event.type)).toContain('paper-take-profit-triggered')
    expect(replay.events.map((event) => event.type)).toContain('paper-position-closed')
  })
})

describe('Événements paper — validation runtime des entrées (Sprint 16)', () => {
  test('not-a-date (accepté au Sprint 15) → invalid-date et createPaperEvent null', () => {
    const issues = validatePaperEventInput('paper-plan-created', 'not-a-date')
    expect(issues).toContain('invalid-date')
    expect(createPaperEvent('paper-plan-created', 'pos-1', 'not-a-date', 'Plan.')).toBeNull()
  })

  test('type inconnu → invalid-type et null', () => {
    const issues = validatePaperEventInput('paper-mystery-type', TS)
    expect(issues).toContain('invalid-type')
    expect(createPaperEvent('paper-mystery-type' as PaperEventType, 'pos-1', TS, 'Plan.')).toBeNull()
  })

  test('occurredAt vide ou blanc → missing-date et null', () => {
    expect(validatePaperEventInput('paper-plan-created', '')).toContain('missing-date')
    expect(validatePaperEventInput('paper-plan-created', '   ')).toContain('missing-date')
    expect(createPaperEvent('paper-plan-created', 'pos-1', '', 'Plan.')).toBeNull()
    expect(createPaperEvent('paper-plan-created', 'pos-1', '   ', 'Plan.')).toBeNull()
  })

  test('date non parseable → invalid-date et null', () => {
    expect(validatePaperEventInput('paper-plan-created', '2026-13-01T00:00:00.000Z')).toContain('invalid-date')
    expect(createPaperEvent('paper-plan-created', 'pos-1', '2026-13-01T00:00:00.000Z', 'Plan.')).toBeNull()
  })

  test('date parseable mais non ISO strict → invalid-date et null', () => {
    expect(validatePaperEventInput('paper-plan-created', '2026-08-01 00:00:00')).toContain('invalid-date')
    expect(validatePaperEventInput('paper-plan-created', '2026-08-01')).toContain('invalid-date')
    expect(createPaperEvent('paper-plan-created', 'pos-1', '2026-08-01 00:00:00', 'Plan.')).toBeNull()
  })

  test('date ISO valide → aucun issue et événement valide', () => {
    expect(validatePaperEventInput('paper-plan-created', TS)).toEqual([])
    const event = createPaperEvent('paper-plan-created', 'pos-1', TS, 'Plan.')
    expect(event).not.toBeNull()
    expect(event?.occurredAt).toBe(TS)
    expect(event?.executionAllowed).toBe(false)
  })
})
