import { describe, expect, test } from 'bun:test'
import { DRAWDOWN_OPERATIONAL_BRAKE, DEFAULT_RISK_CONFIG } from '../src/risk/constants'
import type { RiskConfig } from '../src/risk/types'
import {
  RISK_PARAMETER_REGISTRY,
  confirmedParameters,
  evaluateConfigGate,
  getRiskParameter,
  isParameterPending,
  pendingParameters,
} from '../src/risk/config-registry'

const CONFIRMED_IDS = [
  'drawdown.operational-brake',
  'daily-loss.limit',
  'kill-switch.default-active',
  'execution-allowed',
  'stop-loss.required',
  'take-profit.coherent',
  'cooldown.after-exit',
  'invalidation.signal',
] as const

const PENDING_IDS = [
  'risk-per-trade.pct',
  'leverage.tiers',
  'slippage.rate',
  'fee.rate',
  'emergency-brake.trigger-pct',
  'calc.window',
  'break-even.trigger-r',
  'trailing.atr-mult',
] as const

function gateConfig(overrides: Partial<RiskConfig> = {}): RiskConfig {
  return {
    maxDrawdownPct: 0.1,
    maxDailyLossPct: 0.05,
    killSwitchActive: false,
    maxRiskPerTradePct: 0.02,
    leverageTiers: [{ tier: 1, maxLeverage: 5 }],
    slippageRate: 0.0005,
    emergencyBrakeTriggerPct: null,
    ...overrides,
  }
}

describe('Registre de configuration — structure', () => {
  test('le registre contient exactement les 16 paramètres (8 confirmés + 8 pending)', () => {
    expect(RISK_PARAMETER_REGISTRY).toHaveLength(16)
    expect(confirmedParameters()).toHaveLength(8)
    expect(pendingParameters()).toHaveLength(8)
  })

  test('chaque paramètre documente identifiant, type, unité, statut, source, bornes, comportement, effet', () => {
    for (const parameter of RISK_PARAMETER_REGISTRY) {
      expect(parameter.id).toBeTruthy()
      expect(parameter.type).toBeTruthy()
      expect(parameter.unit).toBeTruthy()
      expect(parameter.status).toBeTruthy()
      expect(parameter.source).toBeTruthy()
      expect(parameter.knownBounds !== undefined).toBe(true)
      expect(parameter.behaviorIfAbsent).toBeTruthy()
      expect(parameter.riskEngineEffect).toBeTruthy()
    }
  })

  test('les identifiants sont uniques', () => {
    const ids = RISK_PARAMETER_REGISTRY.map((parameter) => parameter.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('Registre de configuration — niveau 1 (confirmé)', () => {
  test('tous les paramètres confirmés sont présents avec une valeur non nulle', () => {
    const confirmed = confirmedParameters()
    expect(confirmed.map((parameter) => parameter.id)).toEqual([...CONFIRMED_IDS])
    for (const parameter of confirmed) {
      expect(parameter.status).toBe('confirmed')
      expect(parameter.value).not.toBeNull()
    }
  })

  test('drawdown opérationnel = 0.10, aligné sur la constante DRAWDOWN_OPERATIONAL_BRAKE', () => {
    const drawdown = getRiskParameter('drawdown.operational-brake')
    expect(drawdown).toBeDefined()
    if (drawdown && drawdown.status === 'confirmed') {
      expect(drawdown.value).toBe(0.1)
    }
    expect(DRAWDOWN_OPERATIONAL_BRAKE).toBe(0.1)
  })

  test('kill-switch est confirmé actif par défaut', () => {
    const killSwitch = getRiskParameter('kill-switch.default-active')
    expect(killSwitch?.status).toBe('confirmed')
    if (killSwitch && killSwitch.status === 'confirmed') {
      expect(killSwitch.value).toBe(true)
    }
  })

  test('executionAllowed est confirmé à false (littéral)', () => {
    const execution = getRiskParameter('execution-allowed')
    expect(execution?.status).toBe('confirmed')
    expect(execution?.unit).toBe('literal')
    if (execution && execution.status === 'confirmed') {
      expect(execution.value).toBe(false)
    }
  })

  test('SL obligatoire et TP cohérent sont des règles confirmées', () => {
    expect(getRiskParameter('stop-loss.required')?.status).toBe('confirmed')
    expect(getRiskParameter('take-profit.coherent')?.status).toBe('confirmed')
  })
})

describe('Registre de configuration — niveau 2 (pending)', () => {
  test('tous les paramètres pending ont value: null, une source et une reason', () => {
    const pending = pendingParameters()
    expect(pending.map((parameter) => parameter.id)).toEqual([...PENDING_IDS])
    for (const parameter of pending) {
      expect(parameter.status).toBe('pending')
      expect(parameter.value).toBeNull()
      expect(parameter.source).toBeTruthy()
      expect(parameter.reason).toBeTruthy()
    }
  })

  test('break-even et trailing restent pending (les exemples S09 ne sont pas des constantes)', () => {
    expect(getRiskParameter('break-even.trigger-r')?.status).toBe('pending')
    expect(getRiskParameter('break-even.trigger-r')?.value).toBeNull()
    expect(getRiskParameter('trailing.atr-mult')?.status).toBe('pending')
    expect(getRiskParameter('trailing.atr-mult')?.value).toBeNull()
  })

  test('frais et slippage restent pending sans valeur inventée', () => {
    expect(getRiskParameter('fee.rate')?.status).toBe('pending')
    expect(getRiskParameter('fee.rate')?.value).toBeNull()
    expect(getRiskParameter('slippage.rate')?.status).toBe('pending')
    expect(getRiskParameter('slippage.rate')?.value).toBeNull()
  })

  test('isParameterPending reflète le statut du registre', () => {
    expect(isParameterPending('risk-per-trade.pct')).toBe(true)
    expect(isParameterPending('drawdown.operational-brake')).toBe(false)
    expect(isParameterPending('inconnu')).toBe(false)
  })
})

describe('Registre de configuration — MAX_DRAWDOWN_PCT = -25 non codé', () => {
  test('aucune entrée ne code MAX_DRAWDOWN_PCT = -25', () => {
    const negativeDrawdown = RISK_PARAMETER_REGISTRY.filter(
      (parameter) => parameter.status === 'confirmed' && parameter.value === -0.25,
    )
    expect(negativeDrawdown).toHaveLength(0)
    expect(getRiskParameter('drawdown.max-drawdown-pct')).toBeUndefined()
  })
})

describe('Garde de configuration — no-trade si un paramètre obligatoire est pending', () => {
  test('tous les paramètres obligatoires fournis → paper-ok', () => {
    const result = evaluateConfigGate(gateConfig(), 0.001)
    expect(result.passed).toBe(true)
    expect(result.verdict).toBe('paper-ok')
    expect(result.pendingRequired).toEqual([])
  })

  test('risque par trade pending → no-trade', () => {
    const result = evaluateConfigGate(gateConfig({ maxRiskPerTradePct: null }), 0.001)
    expect(result.passed).toBe(false)
    expect(result.verdict).toBe('no-trade')
    expect(result.pendingRequired).toContain('risk-per-trade.pct')
  })

  test('levier par tier pending → no-trade', () => {
    const result = evaluateConfigGate(gateConfig({ leverageTiers: null }), 0.001)
    expect(result.passed).toBe(false)
    expect(result.verdict).toBe('no-trade')
    expect(result.pendingRequired).toContain('leverage.tiers')
  })

  test('slippage pending → no-trade', () => {
    const result = evaluateConfigGate(gateConfig({ slippageRate: null }), 0.001)
    expect(result.passed).toBe(false)
    expect(result.verdict).toBe('no-trade')
    expect(result.pendingRequired).toContain('slippage.rate')
  })

  test('frais pending → no-trade', () => {
    const result = evaluateConfigGate(gateConfig(), null)
    expect(result.passed).toBe(false)
    expect(result.verdict).toBe('no-trade')
    expect(result.pendingRequired).toContain('fee.rate')
  })

  test('plusieurs paramètres pending → tous listés', () => {
    const result = evaluateConfigGate(
      gateConfig({ maxRiskPerTradePct: null, leverageTiers: null, slippageRate: null }),
      null,
    )
    expect(result.passed).toBe(false)
    expect(result.verdict).toBe('no-trade')
    expect(result.pendingRequired).toEqual([
      'risk-per-trade.pct',
      'leverage.tiers',
      'slippage.rate',
      'fee.rate',
    ])
  })

  test('executionAllowed === false sur toutes les sorties de la garde', () => {
    const results = [
      evaluateConfigGate(gateConfig(), 0.001),
      evaluateConfigGate(gateConfig({ maxRiskPerTradePct: null }), 0.001),
      evaluateConfigGate(gateConfig({ leverageTiers: null }), 0.001),
      evaluateConfigGate(gateConfig({ slippageRate: null }), 0.001),
      evaluateConfigGate(gateConfig(), null),
    ]
    for (const result of results) {
      expect(result.executionAllowed).toBe(false)
    }
  })

  test('la config par défaut du Risk Engine est bloquée (pending + kill-switch actif)', () => {
    // DEFAULT_RISK_CONFIG : valeurs obligatoires pending (null) + killSwitchActive = true.
    const result = evaluateConfigGate(DEFAULT_RISK_CONFIG, null)
    expect(result.verdict).toBe('no-trade')
    expect(result.pendingRequired).toEqual([
      'risk-per-trade.pct',
      'leverage.tiers',
      'slippage.rate',
      'fee.rate',
    ])
    expect(DEFAULT_RISK_CONFIG.killSwitchActive).toBe(true)
  })
})
