// Moteur Machine Learner contrôlé (Sprint 13, étape 4).
// Orchestration pure et locale : validation des features → évaluation shadow
// déterministe → porte d'autorité. Aucune API, aucun modèle externe, aucun
// entraînement, aucun réseau. Seuls les modes disabled et shadow sont
// supportés à cette étape ; paper-assisted et controlled-review produisent un
// résultat no-trade explicite. executionAllowed reste le littéral false.

import { DEFAULT_MODEL_VERSION } from './config'
import { evaluateShadow } from './deterministic-shadow'
import { validateMlFeatures } from './feature-validation'
import { applyAuthorityGate, type AuthorityInput } from './authority-gate'
import type { FeatureValidationResult } from './feature-contract'
import type { AuthorityOutcome, MlInput, MlOutput } from './types'

/** Modes effectivement supportés par le moteur à cette étape. */
export const SUPPORTED_ENGINE_MODES = ['disabled', 'shadow'] as const

export function runMlEngine(input: MlInput): MlOutput {
  const { mode } = input

  if (mode === 'disabled') return disabledOutput(input)
  if (mode === 'paper-assisted' || mode === 'controlled-review') return unsupportedModeOutput(input)

  // mode === 'shadow' uniquement.
  const validation = validateMlFeatures(input)
  if (!validation.valid) return rejectedOutput(input, validation)

  const verdict = evaluateShadow({
    regime: input.regime,
    direction: input.direction,
    selectorScore: input.selectorScore,
    candleCount: input.snapshot.candles.length,
    indicators: input.indicators,
    featureVersion: input.featureVersion,
    modelVersion: DEFAULT_MODEL_VERSION,
  })

  // Signaux déterministes disponibles dans le contrat d'entrée. Le kill-switch,
  // l'emergency brake et le veto sont évalués en amont par la couche Risk : le
  // ML les reçoit consolidés via riskVerdict/paperDecision et ne peut pas les
  // réinventer ici.
  const gateInput: AuthorityInput = {
    killSwitch: 'released',
    emergencyBrake: 'released',
    riskEngine: input.riskVerdict,
    vetoActive: false,
    sentinel: 'allow',
    selector: 'allow',
    paper: input.paperDecision === 'no-trade' ? 'block' : 'allow',
    ml: { action: verdict.recommendedAction, direction: verdict.prediction },
  }
  const gate = applyAuthorityGate(gateInput)

  const reasons = [...verdict.reasons]
  if (gate.outcome.blocked || gate.outcome.conflict) reasons.push(...gate.outcome.reasons)
  const warnings = [...verdict.warnings]
  if (gate.outcome.conflict) {
    warnings.push('Conflit ML / décision déterministe journalisé : la décision déterministe prévaut.')
  }

  return {
    mode: 'shadow',
    prediction: verdict.prediction,
    direction: verdict.prediction,
    probability: verdict.probability,
    confidence: verdict.confidence,
    uncertainty: verdict.uncertainty,
    falseBreakoutRisk: verdict.falseBreakoutRisk,
    regimeContinuationProbability: verdict.regimeContinuationProbability,
    recommendedAction: gate.finalAction,
    featureVersion: input.featureVersion,
    modelVersion: DEFAULT_MODEL_VERSION,
    controlledTimestamp: input.controlledTimestamp,
    reasons,
    warnings,
    authorityOutcome: gate.outcome,
    executionAllowed: false,
  }
}

function staticOutcome(reason: string): AuthorityOutcome {
  return {
    highestLevel: 'ml',
    blocked: true,
    blockedBy: 'ml',
    deterministicWins: false,
    conflict: false,
    reasons: [reason],
    executionAllowed: false,
  }
}

function disabledOutput(input: MlInput): MlOutput {
  const reason = 'ML désactivé : aucune prédiction, aucune recommandation, résultat indisponible.'
  return {
    mode: 'disabled',
    prediction: 'none',
    direction: 'none',
    probability: 0,
    confidence: 0,
    uncertainty: 1,
    falseBreakoutRisk: 0,
    regimeContinuationProbability: 0,
    recommendedAction: 'no-trade',
    featureVersion: input.featureVersion,
    modelVersion: DEFAULT_MODEL_VERSION,
    controlledTimestamp: input.controlledTimestamp,
    reasons: [reason],
    warnings: ['Mode disabled : ML inactif.'],
    authorityOutcome: staticOutcome(reason),
    executionAllowed: false,
  }
}

function unsupportedModeOutput(input: MlInput): MlOutput {
  const reason = `Mode ${input.mode} non implémenté à cette étape (Sprint 13, étape 4) : seuls disabled et shadow sont supportés.`
  return {
    mode: input.mode,
    prediction: 'none',
    direction: 'none',
    probability: 0,
    confidence: 0,
    uncertainty: 1,
    falseBreakoutRisk: 0,
    regimeContinuationProbability: 0,
    recommendedAction: 'no-trade',
    featureVersion: input.featureVersion,
    modelVersion: DEFAULT_MODEL_VERSION,
    controlledTimestamp: input.controlledTimestamp,
    reasons: [reason],
    warnings: [`Mode ${input.mode} non supporté.`],
    authorityOutcome: staticOutcome(reason),
    executionAllowed: false,
  }
}

function rejectedOutput(
  input: MlInput,
  validation: Extract<FeatureValidationResult, { valid: false }>,
): MlOutput {
  const reason = `Entrée rejetée (${validation.code}) : ${validation.reason}`
  return {
    mode: 'shadow',
    prediction: 'none',
    direction: 'none',
    probability: 0,
    confidence: 0,
    uncertainty: 1,
    falseBreakoutRisk: 0,
    regimeContinuationProbability: 0,
    recommendedAction: 'no-trade',
    featureVersion: input.featureVersion,
    modelVersion: DEFAULT_MODEL_VERSION,
    controlledTimestamp: input.controlledTimestamp,
    reasons: [reason],
    warnings: [`Features rejetées : ${validation.code}`],
    authorityOutcome: staticOutcome(reason),
    executionAllowed: false,
  }
}
