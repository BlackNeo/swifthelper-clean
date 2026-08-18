import { describe, expect, test } from 'bun:test'
import type { EntryPlan, PaperDecision } from '../src/selector/types'
import { DEFAULT_RISK_CONFIG } from '../src/risk/constants'
import type {
  RiskAccountState,
  RiskConfig,
  RiskDecision,
  RiskMarketContext,
} from '../src/risk/types'
import { checkDailyLoss, checkDrawdown } from '../src/risk/drawdown-guard'
import {
  checkCooldown,
  checkEntryPlan,
  checkKillSwitch,
  checkStopLoss,
  checkTakeProfit,
} from '../src/risk/veto'
import {
  checkEmergencyBrake,
  emergencyBrakeTransition,
  isEmergencyBrakeTriggered,
} from '../src/risk/emergency-brake'
import { checkFees, checkSlippage, computeCosts } from '../src/risk/costs'
import { computeSizing, resolveLeverageTier } from '../src/risk/position-sizing'
import { evaluateRisk } from '../src/risk/engine'

function entryPlan(overrides: Partial<EntryPlan> = {}): EntryPlan {
  return {
    entryPrice: 100,
    stopLoss: 97,
    takeProfit: 105,
    riskPerUnit: 3,
    riskRewardRatio: 5 / 3,
    hasValidStopLoss: true,
    stopMode: 'atr',
    takeMode: 'atr',
    ...overrides,
  }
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
    entryPlan: entryPlan(),
    riskPct: 0.03,
    reasons: ['Score 72 / 100'],
    rejectionReasons: [],
    state: 'active',
    executionAllowed: false,
    ...overrides,
  }
}

function accountState(overrides: Partial<RiskAccountState> = {}): RiskAccountState {
  return {
    equity: 10000,
    currentDrawdownPct: 0.01,
    currentDailyLossPct: 0.01,
    emergencyBrake: 'released',
    candleIndex: 10,
    cooldownUntil: null,
    ...overrides,
  }
}

const marketContext: RiskMarketContext = { feeRate: 0.001 }

const fullConfig: RiskConfig = {
  maxDrawdownPct: 0.1,
  maxDailyLossPct: 0.05,
  killSwitchActive: false,
  maxRiskPerTradePct: 0.02,
  leverageTiers: [{ tier: 1, maxLeverage: 5 }],
  slippageRate: 0.0005,
  emergencyBrakeTriggerPct: 0.15,
}

describe('Risk Engine — drawdown', () => {
  test('drawdown à 9.99 % : contrôle normal (aucun veto)', () => {
    const result = checkDrawdown(0.0999, 0.1)
    expect(result.passed).toBe(true)
    expect(result.veto).toBeNull()
  })

  test('drawdown à 10 % : blocage des nouvelles entrées', () => {
    const result = checkDrawdown(0.1, 0.1)
    expect(result.passed).toBe(false)
    expect(result.veto).toBe('drawdown-limit')
  })

  test('drawdown supérieur à 10 % : blocage', () => {
    const result = checkDrawdown(0.11, 0.1)
    expect(result.passed).toBe(false)
    expect(result.veto).toBe('drawdown-limit')
  })

  test('valeur de drawdown absente : no-trade', () => {
    const result = checkDrawdown(null, 0.1)
    expect(result.passed).toBe(false)
    expect(result.veto).toBe('drawdown-missing')
  })

  test('valeur de drawdown non validée : no-trade', () => {
    const result = checkDrawdown(Number.NaN, 0.1)
    expect(result.passed).toBe(false)
    expect(result.veto).toBe('drawdown-not-validated')
  })

  test('engine : drawdown 9.99 % avec config complète → paper-ok', () => {
    const result = evaluateRisk(
      decision(),
      accountState({ currentDrawdownPct: 0.0999 }),
      marketContext,
      fullConfig,
    )
    expect(result.verdict).toBe('paper-ok')
    expect(result.vetoes).toEqual([])
  })

  test('engine : drawdown 10 % → no-trade + drawdown-limit', () => {
    const result = evaluateRisk(
      decision(),
      accountState({ currentDrawdownPct: 0.1 }),
      marketContext,
      fullConfig,
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('drawdown-limit')
  })

  test('engine : drawdown absent → no-trade + drawdown-missing', () => {
    const result = evaluateRisk(
      decision(),
      accountState({ currentDrawdownPct: null }),
      marketContext,
      fullConfig,
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('drawdown-missing')
  })
})

describe('Risk Engine — perte journalière', () => {
  test('perte journalière sous le seuil : contrôle normal', () => {
    expect(checkDailyLoss(0.049, 0.05).passed).toBe(true)
  })

  test('perte journalière >= seuil : blocage', () => {
    const result = checkDailyLoss(0.05, 0.05)
    expect(result.passed).toBe(false)
    expect(result.veto).toBe('daily-loss-limit')
  })

  test('perte journalière absente : no-trade', () => {
    expect(checkDailyLoss(null, 0.05).veto).toBe('daily-loss-not-validated')
  })

  test('engine : perte journalière >= seuil → no-trade', () => {
    const result = evaluateRisk(
      decision(),
      accountState({ currentDailyLossPct: 0.05 }),
      marketContext,
      fullConfig,
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('daily-loss-limit')
  })
})

describe('Risk Engine — SL / TP', () => {
  test('SL absent → no-stop-loss', () => {
    expect(checkStopLoss(entryPlan({ hasValidStopLoss: false })).veto).toBe('no-stop-loss')
  })

  test('plan d’entrée absent → invalid-entry-plan', () => {
    expect(checkEntryPlan(null).veto).toBe('invalid-entry-plan')
  })

  test('TP incohérent (long) → tp-incoherent', () => {
    expect(checkTakeProfit(entryPlan({ takeProfit: 95 }), 'long').veto).toBe('tp-incoherent')
  })

  test('TP incohérent (short) → tp-incoherent', () => {
    expect(
      checkTakeProfit(entryPlan({ takeProfit: 102, stopLoss: 103 }), 'short').veto,
    ).toBe('tp-incoherent')
  })

  test('engine : SL absent → no-trade', () => {
    const result = evaluateRisk(
      decision({ entryPlan: entryPlan({ hasValidStopLoss: false }) }),
      accountState(),
      marketContext,
      fullConfig,
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('no-stop-loss')
  })

  test('engine : TP incohérent → no-trade', () => {
    const result = evaluateRisk(
      decision({ entryPlan: entryPlan({ takeProfit: 95 }) }),
      accountState(),
      marketContext,
      fullConfig,
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('tp-incoherent')
  })
})

describe('Risk Engine — levier, frais, slippage', () => {
  test('levier non validé (table absente) → leverage-not-validated', () => {
    expect(resolveLeverageTier(2, null).veto).toBe('leverage-not-validated')
  })

  test('aucun tier ne couvre le levier → leverage-tier-undefined', () => {
    expect(resolveLeverageTier(10, [{ tier: 1, maxLeverage: 5 }]).veto).toBe(
      'leverage-tier-undefined',
    )
  })

  test('frais non validés → fees-not-validated', () => {
    expect(checkFees(null).veto).toBe('fees-not-validated')
  })

  test('slippage non validé → slippage-not-validated', () => {
    expect(checkSlippage(null).veto).toBe('slippage-not-validated')
  })

  test('engine : levier non validé → no-trade', () => {
    const result = evaluateRisk(
      decision(),
      accountState(),
      marketContext,
      { ...fullConfig, leverageTiers: null },
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('leverage-not-validated')
  })

  test('engine : frais non validés → no-trade', () => {
    const result = evaluateRisk(
      decision(),
      accountState(),
      { feeRate: null },
      fullConfig,
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('fees-not-validated')
  })

  test('engine : slippage non validé → no-trade', () => {
    const result = evaluateRisk(
      decision(),
      accountState(),
      marketContext,
      { ...fullConfig, slippageRate: null },
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('slippage-not-validated')
  })
})

describe('Risk Engine — emergency brake, kill-switch, cooldown', () => {
  test('emergency brake : released → armed → tripped', () => {
    expect(emergencyBrakeTransition('released', true)).toBe('armed')
    expect(emergencyBrakeTransition('armed', true)).toBe('tripped')
  })

  test('emergency brake : tripped est collant', () => {
    expect(emergencyBrakeTransition('tripped', false)).toBe('tripped')
    expect(emergencyBrakeTransition('tripped', true)).toBe('tripped')
  })

  test('emergency brake : pas de déclenchement sans seuil validé', () => {
    expect(isEmergencyBrakeTriggered(0.2, null)).toBe(false)
    expect(isEmergencyBrakeTriggered(null, 0.15)).toBe(false)
    expect(isEmergencyBrakeTriggered(0.2, 0.15)).toBe(true)
  })

  test('engine : emergency brake tripped → no-trade', () => {
    const result = evaluateRisk(
      decision(),
      accountState({ emergencyBrake: 'tripped' }),
      marketContext,
      fullConfig,
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('emergency-brake-tripped')
  })

  test('kill-switch actif → kill-switch-active', () => {
    expect(checkKillSwitch(true).veto).toBe('kill-switch-active')
    expect(checkKillSwitch(false).passed).toBe(true)
  })

  test('engine : kill-switch actif par défaut → no-trade', () => {
    const result = evaluateRisk(decision(), accountState(), marketContext, DEFAULT_RISK_CONFIG)
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('kill-switch-active')
  })

  test('cooldown actif → cooldown-active', () => {
    expect(checkCooldown(5, 10).veto).toBe('cooldown-active')
    expect(checkCooldown(10, 10).passed).toBe(true)
  })

  test('engine : cooldown actif → no-trade', () => {
    const result = evaluateRisk(
      decision(),
      accountState({ candleIndex: 5, cooldownUntil: 10 }),
      marketContext,
      fullConfig,
    )
    expect(result.verdict).toBe('no-trade')
    expect(result.vetoes).toContain('cooldown-active')
  })
})

describe('Risk Engine — sizing et coûts', () => {
  test('computeSizing déterministe', () => {
    const result = computeSizing(10000, entryPlan(), 0.02)
    expect(result.veto).toBeNull()
    expect(result.sizing).not.toBeNull()
    if (result.sizing) {
      expect(result.sizing.riskAmount).toBeCloseTo(200, 5)
      expect(result.sizing.size).toBeCloseTo(200 / 3, 5)
      expect(result.sizing.leverage).toBeCloseTo(((200 / 3) * 100) / 10000, 5)
    }
  })

  test('risque par trade non validé → risk-per-trade-not-validated', () => {
    expect(computeSizing(10000, entryPlan(), null).veto).toBe('risk-per-trade-not-validated')
  })

  test('computeCosts théorique', () => {
    const costs = computeCosts(100, 1, 0.001, 0.0005)
    expect(costs).not.toBeNull()
    if (costs) {
      expect(costs.feeCost).toBeCloseTo(0.1, 5)
      expect(costs.slippageCost).toBeCloseTo(0.05, 5)
      expect(costs.totalCost).toBeCloseTo(0.15, 5)
    }
  })
})

describe('Risk Engine — executionAllowed === false partout', () => {
  test('toutes les sorties portent executionAllowed === false', () => {
    const scenarios: RiskDecision[] = [
      evaluateRisk(decision(), accountState(), marketContext, fullConfig),
      evaluateRisk(decision(), accountState(), marketContext, DEFAULT_RISK_CONFIG),
      evaluateRisk(
        decision(),
        accountState({ currentDrawdownPct: 0.2 }),
        marketContext,
        fullConfig,
      ),
      evaluateRisk(
        decision(),
        accountState({ emergencyBrake: 'tripped' }),
        marketContext,
        fullConfig,
      ),
      evaluateRisk(
        decision(),
        accountState({ currentDailyLossPct: 0.1 }),
        marketContext,
        fullConfig,
      ),
      evaluateRisk(decision({ entryPlan: null }), accountState(), marketContext, fullConfig),
    ]

    for (const result of scenarios) {
      expect(result.executionAllowed).toBe(false)
    }
  })
})

describe('Risk Engine — déterminisme (propriété)', () => {
  test('deux appels identiques à evaluateRisk produisent un RiskDecision structurellement égal', () => {
    const inputDecision = decision()
    const inputAccount = accountState()
    const decisionBefore = JSON.stringify(inputDecision)
    const accountBefore = JSON.stringify(inputAccount)

    const first = evaluateRisk(inputDecision, inputAccount, marketContext, fullConfig)
    const second = evaluateRisk(inputDecision, inputAccount, marketContext, fullConfig)

    expect(second).toEqual(first)
    expect(second.verdict).toBe(first.verdict)
    expect(second.vetoes).toEqual(first.vetoes)
    expect(second.vetoReasons).toEqual(first.vetoReasons)
    expect(second.sizing).toEqual(first.sizing)
    expect(second.costs).toEqual(first.costs)
    expect(second.guardrails).toEqual(first.guardrails)
    expect(second.killSwitch).toBe(first.killSwitch)
    expect(second.emergencyBrake).toBe(first.emergencyBrake)
    expect(second.executionAllowed).toBe(false)
    expect(JSON.stringify(inputDecision)).toBe(decisionBefore)
    expect(JSON.stringify(inputAccount)).toBe(accountBefore)
  })
})
