// Authority gate (Sprint 13, étape 3).
// Fonction pure appliquant la hiérarchie d'autorité stricte :
//   kill-switch → emergency brake → Risk Engine → veto → Sentinel → Selector
//   → Paper → ML.
// En cas de conflit, la décision déterministe gagne, le conflit est signalé et
// executionAllowed reste false. Le ML ne peut jamais ouvrir une position,
// envoyer un ordre, passer en live ni modifier un garde-fou.

import type { EmergencyBrakeState, KillSwitchState, RiskVerdict } from '../risk/types'
import {
  mlActions,
  mlDirections,
  type AuthorityLevel,
  type AuthorityOutcome,
  type MlAction,
  type MlDirection,
} from './types'

export type EngineSignal = 'allow' | 'block'

// Recommandation ML : uniquement une action + une direction informatives.
// Les champs « never » interdisent au type toute tentative d'ouverture,
// d'ordre, de passage en live ou de modification des garde-fous.
export type MlRecommendation = {
  action: MlAction
  direction: MlDirection
  opensPosition?: never
  sendsOrder?: never
  switchesLive?: never
  increasesRisk?: never
  increasesLeverage?: never
  modifiesStopLoss?: never
  removesStopLoss?: never
  modifiesTakeProfit?: never
  ignoresCooldown?: never
  ignoresDrawdown?: never
  modifiesExecutionAllowed?: never
}

export type AuthorityInput = {
  killSwitch: KillSwitchState
  emergencyBrake: EmergencyBrakeState
  riskEngine: RiskVerdict
  vetoActive: boolean
  sentinel: EngineSignal
  selector: EngineSignal
  paper: EngineSignal
  ml: MlRecommendation
}

export type AuthorityDecision = {
  outcome: AuthorityOutcome
  /** Action retenue après la porte : no-trade dès qu'un bloc existe. */
  finalAction: MlAction
  /** Action proposée par le ML (avant la porte), conservée pour signalement. */
  proposedAction: MlAction
}

// Actions ML « actives » : entrent en conflit avec un bloc déterministe.
const CONFLICTING_ACTIONS: readonly string[] = ['rank-up', 'rank-down', 'paper-candidate', 'reduce-risk']

// Champs que le ML n'a jamais le droit de fournir.
const FORBIDDEN_ML_FIELDS: readonly { field: string; label: string }[] = [
  { field: 'opensPosition', label: 'ouvrir une position' },
  { field: 'sendsOrder', label: 'envoyer un ordre' },
  { field: 'switchesLive', label: 'passer en live' },
  { field: 'increasesRisk', label: 'augmenter le risque' },
  { field: 'increasesLeverage', label: 'augmenter le levier' },
  { field: 'modifiesStopLoss', label: 'modifier le stop-loss' },
  { field: 'removesStopLoss', label: 'supprimer le stop-loss' },
  { field: 'modifiesTakeProfit', label: 'modifier le take-profit' },
  { field: 'ignoresCooldown', label: 'ignorer le cooldown' },
  { field: 'ignoresDrawdown', label: 'ignorer le drawdown' },
  { field: 'modifiesExecutionAllowed', label: 'modifier executionAllowed' },
]

// Première autorité déterministe bloquante, dans l'ordre strict de priorité.
function blockingLevel(input: AuthorityInput): AuthorityLevel | null {
  if (input.killSwitch === 'active') return 'kill-switch'
  if (input.emergencyBrake === 'tripped') return 'emergency-brake'
  if (input.riskEngine === 'no-trade') return 'risk-engine'
  if (input.vetoActive) return 'veto'
  if (input.sentinel === 'block') return 'sentinel'
  if (input.selector === 'block') return 'selector'
  if (input.paper === 'block') return 'paper-engine'
  return null
}

function mlViolation(ml: MlRecommendation): string | null {
  if (!(mlActions as readonly string[]).includes(ml.action)) {
    return `Action ML inconnue ou non autorisée : ${String(ml.action)}`
  }
  if (!(mlDirections as readonly string[]).includes(ml.direction)) {
    return `Direction ML inconnue ou non autorisée : ${String(ml.direction)}`
  }
  for (const { field, label } of FORBIDDEN_ML_FIELDS) {
    if ((ml as Record<string, unknown>)[field] !== undefined) {
      return `Le ML tente de ${label} : refusé.`
    }
  }
  return null
}

export function applyAuthorityGate(input: AuthorityInput): AuthorityDecision {
  const ml = input.ml
  const violation = mlViolation(ml)
  const deterministicBlock = blockingLevel(input)

  const mlActed = CONFLICTING_ACTIONS.includes(ml.action)
  const conflict = mlActed && deterministicBlock !== null
  const deterministicWins = conflict
  const blocked = deterministicBlock !== null || violation !== null
  const blockedBy = deterministicBlock ?? (violation !== null ? 'ml' : null)

  const reasons: string[] = []
  switch (deterministicBlock) {
    case 'kill-switch':
      reasons.push('Kill-switch actif : tout est bloqué.')
      break
    case 'emergency-brake':
      reasons.push('Emergency brake déclenché : tout est bloqué.')
      break
    case 'risk-engine':
      reasons.push('Risk Engine : verdict no-trade.')
      break
    case 'veto':
      reasons.push('Veto souverain actif : décision déterministe refusée.')
      break
    case 'sentinel':
      reasons.push('Règles Sentinel bloquantes.')
      break
    case 'selector':
      reasons.push('Règles Selector bloquantes.')
      break
    case 'paper-engine':
      reasons.push('Paper Engine : plan refusé.')
      break
    default:
      break
  }
  if (violation !== null) reasons.push(violation)
  if (conflict) reasons.push('Conflit ML / moteur déterministe : la décision déterministe prévaut.')
  if (!blocked) reasons.push('Aucun bloc déterministe : recommandation ML transmise à titre informatif.')

  const outcome: AuthorityOutcome = {
    highestLevel: blockedBy ?? 'ml',
    blocked,
    blockedBy,
    deterministicWins,
    conflict,
    reasons,
    executionAllowed: false,
  }

  return {
    outcome,
    finalAction: blocked ? 'no-trade' : ml.action,
    proposedAction: ml.action,
  }
}
