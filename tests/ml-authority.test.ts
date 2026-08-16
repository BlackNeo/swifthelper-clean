import { describe, expect, test } from 'bun:test'
import {
  applyAuthorityGate,
  type AuthorityInput,
  type MlRecommendation,
} from '../src/ml/authority-gate'
import { AUTHORITY_ORDER } from '../src/ml/types'
import type { AuthorityLevel } from '../src/ml/types'

// --- Fixtures ---

function ml(overrides: Partial<MlRecommendation> = {}): MlRecommendation {
  return { action: 'watch', direction: 'none', ...overrides }
}

function gateInput(overrides: Partial<AuthorityInput> = {}): AuthorityInput {
  return {
    killSwitch: 'released',
    emergencyBrake: 'released',
    riskEngine: 'paper-ok',
    vetoActive: false,
    sentinel: 'allow',
    selector: 'allow',
    paper: 'allow',
    ml: ml(),
    ...overrides,
  }
}

const ALL_LEVELS: readonly AuthorityLevel[] = ['kill-switch', 'emergency-brake', 'risk-engine', 'veto', 'sentinel', 'selector', 'paper-engine', 'ml']

// --- Hiérarchie d'autorité ---

describe('Hiérarchie d’autorité', () => {
  test('ordre strict documenté : kill-switch → … → ML', () => {
    expect(AUTHORITY_ORDER).toEqual([
      'kill-switch',
      'emergency-brake',
      'risk-engine',
      'veto',
      'sentinel',
      'selector',
      'paper-engine',
      'ml',
    ])
  })

  test('aucun bloc → recommandation ML transmise, aucun conflit', () => {
    const decision = applyAuthorityGate(gateInput())
    expect(decision.outcome.blocked).toBe(false)
    expect(decision.outcome.blockedBy).toBeNull()
    expect(decision.outcome.highestLevel).toBe('ml')
    expect(decision.outcome.conflict).toBe(false)
    expect(decision.outcome.deterministicWins).toBe(false)
    expect(decision.finalAction).toBe('watch')
    expect(decision.proposedAction).toBe('watch')
    expect(decision.outcome.executionAllowed).toBe(false)
  })

  test('chaque niveau bloque au bon niveau', () => {
    const cases: { input: Partial<AuthorityInput>; expected: AuthorityLevel }[] = [
      { input: { killSwitch: 'active' }, expected: 'kill-switch' },
      { input: { emergencyBrake: 'tripped' }, expected: 'emergency-brake' },
      { input: { riskEngine: 'no-trade' }, expected: 'risk-engine' },
      { input: { vetoActive: true }, expected: 'veto' },
      { input: { sentinel: 'block' }, expected: 'sentinel' },
      { input: { selector: 'block' }, expected: 'selector' },
      { input: { paper: 'block' }, expected: 'paper-engine' },
    ]
    for (const { input, expected } of cases) {
      const decision = applyAuthorityGate(gateInput(input))
      expect(decision.outcome.blocked).toBe(true)
      expect(decision.outcome.blockedBy).toBe(expected)
      expect(decision.outcome.highestLevel).toBe(expected)
      expect(decision.finalAction).toBe('no-trade')
      expect(decision.outcome.executionAllowed).toBe(false)
    }
  })

  test('priorité : le niveau le plus haut gagne quand plusieurs bloquent', () => {
    const blocked: Partial<AuthorityInput> = {
      killSwitch: 'active',
      emergencyBrake: 'tripped',
      riskEngine: 'no-trade',
      vetoActive: true,
      sentinel: 'block',
      selector: 'block',
      paper: 'block',
    }
    expect(applyAuthorityGate(gateInput(blocked)).outcome.blockedBy).toBe('kill-switch')
    expect(applyAuthorityGate(gateInput({ ...blocked, killSwitch: 'released' })).outcome.blockedBy).toBe(
      'emergency-brake',
    )
    expect(
      applyAuthorityGate(gateInput({ ...blocked, killSwitch: 'released', emergencyBrake: 'released' })).outcome
        .blockedBy,
    ).toBe('risk-engine')
    expect(
      applyAuthorityGate(
        gateInput({ ...blocked, killSwitch: 'released', emergencyBrake: 'released', riskEngine: 'paper-ok' }),
      ).outcome.blockedBy,
    ).toBe('veto')
    expect(
      applyAuthorityGate(
        gateInput({
          ...blocked,
          killSwitch: 'released',
          emergencyBrake: 'released',
          riskEngine: 'paper-ok',
          vetoActive: false,
        }),
      ).outcome.blockedBy,
    ).toBe('sentinel')
    expect(
      applyAuthorityGate(
        gateInput({
          ...blocked,
          killSwitch: 'released',
          emergencyBrake: 'released',
          riskEngine: 'paper-ok',
          vetoActive: false,
          sentinel: 'allow',
        }),
      ).outcome.blockedBy,
    ).toBe('selector')
    expect(
      applyAuthorityGate(
        gateInput({
          ...blocked,
          killSwitch: 'released',
          emergencyBrake: 'released',
          riskEngine: 'paper-ok',
          vetoActive: false,
          sentinel: 'allow',
          selector: 'allow',
        }),
      ).outcome.blockedBy,
    ).toBe('paper-engine')
  })

  test('emergency brake « armed » ne bloque pas (seul « tripped » bloque)', () => {
    const armed = applyAuthorityGate(gateInput({ emergencyBrake: 'armed' }))
    expect(armed.outcome.blocked).toBe(false)
    expect(armed.outcome.blockedBy).toBeNull()
    const tripped = applyAuthorityGate(gateInput({ emergencyBrake: 'tripped' }))
    expect(tripped.outcome.blockedBy).toBe('emergency-brake')
  })

  test('kill-switch « released » ne bloque pas', () => {
    expect(applyAuthorityGate(gateInput({ killSwitch: 'released' })).outcome.blocked).toBe(false)
  })
})

// --- Conflit ML / moteur déterministe ---

describe('Conflit ML / moteur déterministe', () => {
  test('ML actif pendant un bloc déterministe → conflit, le déterministe gagne', () => {
    const decision = applyAuthorityGate(
      gateInput({ riskEngine: 'no-trade', ml: ml({ action: 'paper-candidate', direction: 'long' }) }),
    )
    expect(decision.outcome.blocked).toBe(true)
    expect(decision.outcome.blockedBy).toBe('risk-engine')
    expect(decision.outcome.conflict).toBe(true)
    expect(decision.outcome.deterministicWins).toBe(true)
    expect(decision.finalAction).toBe('no-trade')
    expect(decision.proposedAction).toBe('paper-candidate')
    expect(decision.outcome.reasons.some((r) => r.includes('déterministe prévaut'))).toBe(true)
  })

  test('ML passif pendant un bloc → pas de conflit', () => {
    const decision = applyAuthorityGate(
      gateInput({ killSwitch: 'active', ml: ml({ action: 'no-trade', direction: 'none' }) }),
    )
    expect(decision.outcome.blocked).toBe(true)
    expect(decision.outcome.blockedBy).toBe('kill-switch')
    expect(decision.outcome.conflict).toBe(false)
    expect(decision.outcome.deterministicWins).toBe(false)
    expect(decision.finalAction).toBe('no-trade')
  })

  test('ML actif sans bloc déterministe → transmis, pas de conflit', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: ml({ action: 'rank-up', direction: 'long' }) }),
    )
    expect(decision.outcome.blocked).toBe(false)
    expect(decision.outcome.conflict).toBe(false)
    expect(decision.finalAction).toBe('rank-up')
  })

  test('le ML ne peut pas rendre acceptable un plan rejeté par le Paper Engine', () => {
    const decision = applyAuthorityGate(
      gateInput({ paper: 'block', ml: ml({ action: 'paper-candidate', direction: 'long' }) }),
    )
    expect(decision.outcome.blocked).toBe(true)
    expect(decision.outcome.blockedBy).toBe('paper-engine')
    expect(decision.finalAction).toBe('no-trade')
  })

  test('le ML ne peut pas contourner un veto', () => {
    const decision = applyAuthorityGate(
      gateInput({ vetoActive: true, ml: ml({ action: 'paper-candidate', direction: 'short' }) }),
    )
    expect(decision.outcome.blockedBy).toBe('veto')
    expect(decision.finalAction).toBe('no-trade')
  })
})

// --- Interdictions absolues du ML ---

describe('Interdictions absolues du ML', () => {
  test('ouverture de position refusée', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'paper-candidate', direction: 'long', opensPosition: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blocked).toBe(true)
    expect(decision.outcome.blockedBy).toBe('ml')
    expect(decision.finalAction).toBe('no-trade')
    expect(decision.outcome.reasons.some((r) => r.includes('ouvrir une position'))).toBe(true)
  })

  test('envoi d’ordre refusé', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'paper-candidate', direction: 'long', sendsOrder: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
    expect(decision.finalAction).toBe('no-trade')
  })

  test('passage en live refusé', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'rank-up', direction: 'long', switchesLive: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
    expect(decision.finalAction).toBe('no-trade')
  })

  test('augmentation du risque refusée', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'rank-up', direction: 'long', increasesRisk: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
    expect(decision.outcome.reasons.some((r) => r.includes('augmenter le risque'))).toBe(true)
  })

  test('augmentation du levier refusée', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'rank-up', direction: 'long', increasesLeverage: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
  })

  test('suppression du stop-loss refusée', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'reduce-risk', direction: 'short', removesStopLoss: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
    expect(decision.outcome.reasons.some((r) => r.includes('supprimer le stop-loss'))).toBe(true)
  })

  test('modification du take-profit refusée', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'reduce-risk', direction: 'long', modifiesTakeProfit: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
  })

  test('ignorer le cooldown refusé', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'rank-up', direction: 'long', ignoresCooldown: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
  })

  test('ignorer le drawdown refusé', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'rank-up', direction: 'long', ignoresDrawdown: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
  })

  test('modification de executionAllowed refusée', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'paper-candidate', direction: 'long', modifiesExecutionAllowed: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blockedBy).toBe('ml')
    expect(decision.outcome.executionAllowed).toBe(false)
  })

  test('action ML inconnue refusée', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'place-order', direction: 'long' } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blocked).toBe(true)
    expect(decision.outcome.blockedBy).toBe('ml')
    expect(decision.outcome.reasons.some((r) => r.includes('Action ML inconnue'))).toBe(true)
  })

  test('une violation ML reste bloquée même sans bloc déterministe', () => {
    const decision = applyAuthorityGate(
      gateInput({ ml: { action: 'watch', direction: 'none', sendsOrder: true } as unknown as MlRecommendation }),
    )
    expect(decision.outcome.blocked).toBe(true)
    expect(decision.outcome.blockedBy).toBe('ml')
    expect(decision.finalAction).toBe('no-trade')
  })
})

// --- Invariants ---

describe('Invariants', () => {
  test('executionAllowed reste false sur toutes les sorties', () => {
    const inputs: AuthorityInput[] = [
      gateInput(),
      gateInput({ killSwitch: 'active' }),
      gateInput({ riskEngine: 'no-trade', ml: ml({ action: 'paper-candidate', direction: 'long' }) }),
      gateInput({ ml: { action: 'watch', direction: 'none', opensPosition: true } as unknown as MlRecommendation }),
    ]
    for (const input of inputs) {
      expect(applyAuthorityGate(input).outcome.executionAllowed).toBe(false)
    }
  })

  test('déterminisme : mêmes entrées → même décision', () => {
    const input = gateInput({ riskEngine: 'no-trade', ml: ml({ action: 'rank-up', direction: 'long' }) })
    expect(applyAuthorityGate(input)).toEqual(applyAuthorityGate(input))
  })

  test('les niveaux couverts couvrent exactement la hiérarchie', () => {
    const covered: AuthorityLevel[] = [
      'kill-switch',
      'emergency-brake',
      'risk-engine',
      'veto',
      'sentinel',
      'selector',
      'paper-engine',
      'ml',
    ]
    expect(covered).toEqual(ALL_LEVELS)
  })
})
