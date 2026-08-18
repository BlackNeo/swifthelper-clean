import { describe, expect, test } from 'bun:test'
import type { OhlcvCandle } from '../src/sentinel/types'
import { DEFAULT_CONFIG } from '../src/selector/constants'
import { runEngine } from '../src/selector/engine'
import type { IndicatorBundle } from '../src/selector/indicators'
import {
  applyCooldown,
  isInCooldown,
  managePosition,
  nextEntrySize,
  type Position,
} from '../src/selector/position'
import { buildEntryPlan, evaluateRiskGate } from '../src/selector/risk-gate'
import type { UniverseItem } from '../src/selector/types'

type CandleOpts = { rangeRatio?: number; volume?: number; lastVolume?: number }

function makeCandles(closes: number[], opts: CandleOpts = {}): OhlcvCandle[] {
  const rangeRatio = opts.rangeRatio ?? 0.01
  const volume = opts.volume ?? 100
  const lastVolume = opts.lastVolume ?? volume
  return closes.map((close, i) => {
    const open = i === 0 ? close : closes[i - 1]
    const high = Math.max(open, close) * (1 + rangeRatio / 2)
    const low = Math.min(open, close) * (1 - rangeRatio / 2)
    return {
      timestamp: new Date(Date.UTC(2026, 7, 1, 0, i)).toISOString(),
      open,
      high,
      low,
      close,
      volume: i === closes.length - 1 ? lastVolume : volume,
    }
  })
}

type ItemOpts = { rangeRatio?: number; liquidity?: number; feeRate?: number; lastVolume?: number }

function item(symbol: string, closes: number[], opts: ItemOpts = {}): UniverseItem {
  return {
    symbol,
    snapshot: {
      id: `s-${symbol}`,
      symbol,
      source: 'fixture',
      capturedAt: '2026-08-01T00:00:00.000Z',
      timeframe: '1h',
      candles: makeCandles(closes, { rangeRatio: opts.rangeRatio, lastVolume: opts.lastVolume }),
    },
    liquidity: opts.liquidity ?? 0.8,
    feeRate: opts.feeRate ?? 0.001,
  }
}

const rising = (n = 45) => Array.from({ length: n }, (_, i) => 100 + i * 1.4)
const falling = (n = 45) => Array.from({ length: n }, (_, i) => 160 - i * 1.4)
const flat = (n = 45) => Array.from({ length: n }, () => 100)

function fakeBundle(atr = 2): IndicatorBundle {
  return {
    emaFast: 10,
    emaMid: 9,
    emaSlow: 8,
    emaAlignedBull: true,
    emaAlignedBear: false,
    atr,
    atrPct: 0.02,
    plusDI: 30,
    minusDI: 20,
    adx: 25,
    momentum: 0.05,
    breakoutBull: true,
    breakoutBear: false,
    volumeRatio: 1.5,
    volumeConfirmed: true,
    feeCoverage: 20,
    valid: true,
  }
}

function position(overrides: Partial<Position> = {}): Position {
  return {
    symbol: 'X',
    strategy: 'trend-follow',
    direction: 'long',
    entryPrice: 100,
    stopLoss: 97,
    takeProfit: 106,
    riskPerUnit: 3,
    size: 1,
    partialTaken: false,
    breakeven: false,
    trailingStop: null,
    cooldownUntil: 0,
    ...overrides,
  }
}

function candle(open: number, high: number, low: number, close: number): OhlcvCandle {
  return {
    timestamp: '2026-08-01T00:00:00.000Z',
    open,
    high,
    low,
    close,
    volume: 100,
  }
}

describe('moteur de sélection — sélection dynamique', () => {
  test('bull et bear sélectionnés, marché plat gelé', () => {
    const universe = [
      item('BULL', rising(), { lastVolume: 300 }),
      item('BEAR', falling(), { lastVolume: 300 }),
      item('FLAT', flat()),
    ]
    const report = runEngine(universe, { killSwitchActive: false })

    expect(report.summary.scanned).toBe(3)
    expect(report.summary.selected).toBe(2)
    expect(report.selected.map((d) => d.symbol).sort()).toEqual(['BEAR', 'BULL'])

    const flatDecision = report.decisions.find((d) => d.symbol === 'FLAT')
    expect(flatDecision?.decision).toBe('no-trade')
    expect(flatDecision?.state).toBe('frozen')
    expect(flatDecision?.rejectionReasons).toContain('marché ranging, quiet ou contradictoire')
  })

  test('au-delà de maxActive, les excédentaires passent en watch', () => {
    const universe = Array.from({ length: 8 }, (_, i) =>
      item(`B${i}`, rising(), { lastVolume: 300 }),
    )
    const report = runEngine(universe, { killSwitchActive: false, maxActive: 6 })

    expect(report.summary.selected).toBe(6)
    expect(report.summary.watch).toBe(2)
    for (const decision of report.watch) {
      expect(decision.decision).not.toBe('no-trade')
      expect(decision.rejectionReasons).toContain('hors limite d’actifs actifs (sélection top N)')
    }
  })

  test('décision explicable et executionAllowed === false partout', () => {
    const report = runEngine([item('BULL', rising(), { lastVolume: 300 })], {
      killSwitchActive: false,
    })
    const decision = report.selected[0]
    expect(decision.reasons.length).toBeGreaterThan(0)
    expect(decision.reasons.some((r) => r.includes('Score'))).toBe(true)
    for (const d of report.decisions) {
      expect(d.executionAllowed).toBe(false)
    }
  })
})

describe('moteur de sélection — non-trading (NO_TRADE)', () => {
  test('kill-switch actif → tout est NO_TRADE', () => {
    const universe = [
      item('BULL', rising(), { lastVolume: 300 }),
      item('BEAR', falling(), { lastVolume: 300 }),
    ]
    const report = runEngine(universe)

    expect(report.summary.killSwitchActive).toBe(true)
    expect(report.summary.selected).toBe(0)
    for (const d of report.decisions) {
      expect(d.decision).toBe('no-trade')
      expect(d.state).toBe('frozen')
      expect(d.rejectionReasons).toContain('kill-switch actif')
    }
  })

  test('liquidité insuffisante → frozen', () => {
    const report = runEngine(
      [item('BULL', rising(), { lastVolume: 300, liquidity: 0.1 })],
      { killSwitchActive: false },
    )
    expect(report.decisions[0].rejectionReasons).toContain('liquidité insuffisante')
  })

  test('frais non couverts → frozen', () => {
    const report = runEngine(
      [item('BULL', rising(), { lastVolume: 300, feeRate: 0.02 })],
      { killSwitchActive: false },
    )
    expect(report.decisions[0].rejectionReasons).toContain('frais non couverts')
  })

  test('données insuffisantes → frozen', () => {
    const report = runEngine(
      [item('SHORT', [100, 101, 102, 103, 104], { lastVolume: 300 })],
      { killSwitchActive: false },
    )
    expect(report.decisions[0].rejectionReasons).toContain('données insuffisantes')
  })

  test('volatilité excessive → frozen', () => {
    const report = runEngine(
      [item('BULL', rising(), { lastVolume: 300, rangeRatio: 0.2 })],
      { killSwitchActive: false },
    )
    expect(report.decisions[0].rejectionReasons).toContain('volatilité excessive')
  })

  test('drawdown trop important → frozen', () => {
    const report = runEngine([item('BULL', rising(), { lastVolume: 300 })], {
      killSwitchActive: false,
      currentDrawdownPct: 0.15,
    })
    expect(report.summary.selected).toBe(0)
    expect(report.decisions[0].rejectionReasons).toContain('drawdown trop important')
  })

  test('perte journalière dépassée → frozen', () => {
    const report = runEngine([item('BULL', rising(), { lastVolume: 300 })], {
      killSwitchActive: false,
      currentDailyLossPct: 0.06,
    })
    expect(report.summary.selected).toBe(0)
    expect(report.decisions[0].rejectionReasons).toContain('perte journalière dépassée')
  })

  test('score inférieur au seuil → NO_TRADE (risk gate)', () => {
    const result = evaluateRiskGate({
      direction: 'long',
      regime: 'bull',
      dataQuality: 'valid',
      riskFlags: [],
      score: 20,
      feeCoverage: 10,
      liquidity: 0.8,
      entryPlan: {
        entryPrice: 100,
        stopLoss: 97,
        takeProfit: 105,
        riskPerUnit: 3,
        riskRewardRatio: 1.67,
        hasValidStopLoss: true,
        stopMode: 'atr',
        takeMode: 'atr',
      },
      config: { ...DEFAULT_CONFIG, killSwitchActive: false },
    })
    expect(result.passed).toBe(false)
    expect(result.noTradeReasons).toContain('score inférieur au seuil')
  })
})

describe('moteur de sélection — SL/TP et symétrie LONG/SHORT', () => {
  test('plan LONG : SL < entrée < TP', () => {
    const plan = buildEntryPlan(100, 'long', 2, DEFAULT_CONFIG)
    expect(plan.hasValidStopLoss).toBe(true)
    expect(plan.stopLoss).toBe(97)
    expect(plan.takeProfit).toBe(105)
    expect(plan.riskPerUnit).toBe(3)
    expect(plan.riskRewardRatio).toBeCloseTo(5 / 3, 5)
  })

  test('plan SHORT : SL > entrée > TP', () => {
    const plan = buildEntryPlan(100, 'short', 2, DEFAULT_CONFIG)
    expect(plan.hasValidStopLoss).toBe(true)
    expect(plan.stopLoss).toBe(103)
    expect(plan.takeProfit).toBe(95)
    expect(plan.riskPerUnit).toBe(3)
  })

  test('TP fixe (risk:reward) disponible', () => {
    const config = { ...DEFAULT_CONFIG, tpMode: 'fixed-rr' as const, tpRiskReward: 2 }
    const plan = buildEntryPlan(100, 'long', 2, config)
    expect(plan.takeProfit).toBe(106)
  })

  test('symétrie LONG/SHORT du plan', () => {
    const longPlan = buildEntryPlan(100, 'long', 2, DEFAULT_CONFIG)
    const shortPlan = buildEntryPlan(100, 'short', 2, DEFAULT_CONFIG)
    expect(longPlan.riskPerUnit).toBeCloseTo(shortPlan.riskPerUnit, 5)
    expect(longPlan.riskRewardRatio).toBeCloseTo(shortPlan.riskRewardRatio, 5)
    expect(100 - longPlan.stopLoss).toBeCloseTo(shortPlan.stopLoss - 100, 5)
    expect(longPlan.takeProfit - 100).toBeCloseTo(100 - shortPlan.takeProfit, 5)
  })

  test('symétrie LONG/SHORT du moteur complet', () => {
    const bull = runEngine([item('BULL', rising(), { lastVolume: 300 })], {
      killSwitchActive: false,
    })
    const bear = runEngine([item('BEAR', falling(), { lastVolume: 300 })], {
      killSwitchActive: false,
    })
    const b = bull.decisions[0]
    const s = bear.decisions[0]

    expect(b.decision).toBe('paper-long')
    expect(s.decision).toBe('paper-short')

    const bPlan = b.entryPlan
    const sPlan = s.entryPlan
    expect(bPlan).not.toBeNull()
    expect(sPlan).not.toBeNull()
    if (bPlan && sPlan) {
      expect(bPlan.stopLoss).toBeLessThan(bPlan.entryPrice)
      expect(bPlan.takeProfit).toBeGreaterThan(bPlan.entryPrice)
      expect(sPlan.stopLoss).toBeGreaterThan(sPlan.entryPrice)
      expect(sPlan.takeProfit).toBeLessThan(sPlan.entryPrice)
    }
    expect(b.riskPct).not.toBeNull()
    expect(s.riskPct).not.toBeNull()
  })
})

describe('moteur de sélection — gestion de position', () => {
  test('stop-loss atteint → sortie SL', () => {
    const result = managePosition(
      position(),
      candle(101, 102, 96, 99),
      fakeBundle(),
      'bull',
      'long',
      DEFAULT_CONFIG,
    )
    expect(result.action).toBe('exit-stop-loss')
  })

  test('take-profit partiel puis sortie totale', () => {
    const first = managePosition(
      position(),
      candle(101, 107, 100.5, 105),
      fakeBundle(),
      'bull',
      'long',
      DEFAULT_CONFIG,
    )
    expect(first.action).toBe('exit-partial')
    expect(first.position.partialTaken).toBe(true)
    expect(first.position.breakeven).toBe(true)
    expect(first.position.stopLoss).toBe(100)

    const second = managePosition(
      first.position,
      candle(102, 107, 101.5, 105),
      fakeBundle(),
      'bull',
      'long',
      DEFAULT_CONFIG,
    )
    expect(second.action).toBe('exit-take-profit')
  })

  test('invalidation du signal → sortie', () => {
    const result = managePosition(
      position(),
      candle(101, 103, 100, 102),
      fakeBundle(),
      'bull',
      'none',
      DEFAULT_CONFIG,
    )
    expect(result.action).toBe('exit-invalidation')
  })

  test('changement de régime défavorable → sortie', () => {
    const result = managePosition(
      position(),
      candle(101, 103, 100, 102),
      fakeBundle(),
      'bear',
      'long',
      DEFAULT_CONFIG,
    )
    expect(result.action).toBe('exit-regime-change')
  })

  test('break-even après mouvement favorable', () => {
    const result = managePosition(
      position(),
      candle(101, 104.5, 101.5, 104),
      fakeBundle(),
      'bull',
      'long',
      DEFAULT_CONFIG,
    )
    expect(result.action).toBe('move-to-breakeven')
    expect(result.position.stopLoss).toBe(100)
  })

  test('trailing stop après break-even', () => {
    const result = managePosition(
      position({ breakeven: true, stopLoss: 100 }),
      candle(103, 105.5, 102.5, 105),
      fakeBundle(),
      'bull',
      'long',
      DEFAULT_CONFIG,
    )
    expect(result.action).toBe('update-trailing')
    expect(result.position.trailingStop).toBe(102)
    expect(result.position.stopLoss).toBe(102)
  })

  test('cooldown après sortie ou perte', () => {
    const cooled = applyCooldown(position(), 10, DEFAULT_CONFIG)
    expect(cooled.cooldownUntil).toBe(13)
    expect(isInCooldown(cooled, 11)).toBe(true)
    expect(isInCooldown(cooled, 13)).toBe(false)
  })

  test('interdiction du martingale (taille jamais augmentée après perte)', () => {
    expect(nextEntrySize(10, 5, true)).toEqual({ size: 5, increasedAfterLoss: false })
    expect(nextEntrySize(5, 10, true)).toEqual({ size: 5, increasedAfterLoss: false })
    expect(nextEntrySize(10, 10, false)).toEqual({ size: 10, increasedAfterLoss: false })
  })
})

describe('moteur de sélection — déterminisme (propriété)', () => {
  test('deux appels identiques à runEngine produisent un rapport structurellement égal', () => {
    const universe = [
      item('BULL', rising(), { lastVolume: 300 }),
      item('BEAR', falling(), { lastVolume: 300 }),
    ]
    const before = JSON.stringify(universe)

    const first = runEngine(universe, { killSwitchActive: false })
    const second = runEngine(universe, { killSwitchActive: false })

    expect(second).toEqual(first)
    expect(second.summary).toEqual(first.summary)
    expect(second.decisions).toEqual(first.decisions)
    expect(second.selected).toEqual(first.selected)
    expect(second.watch).toEqual(first.watch)
    expect(second.frozen).toEqual(first.frozen)
    expect(second.selected.map((d) => d.symbol)).toEqual(first.selected.map((d) => d.symbol))
    expect(second.summary.killSwitchActive).toBe(false)
    expect(second.decisions.every((d) => d.executionAllowed === false)).toBe(true)
    expect(JSON.stringify(universe)).toBe(before)
  })
})
