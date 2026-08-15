// Emergency brake : machine à états pure et déterministe.
// `tripped` est collant : seule une réinitialisation explicite (paper-only) permet
// de revenir à `released`. Aucun broker, aucun ordre, aucun effet exécutable.

import type { EmergencyBrakeState, VetoCheck } from './types'

export function isEmergencyBrakeTriggered(
  triggerPct: number | null | undefined,
  thresholdPct: number | null,
): boolean {
  if (thresholdPct === null || triggerPct === null || triggerPct === undefined) return false
  if (!Number.isFinite(thresholdPct) || !Number.isFinite(triggerPct)) return false
  return triggerPct >= thresholdPct
}

export function emergencyBrakeTransition(
  state: EmergencyBrakeState,
  triggered: boolean,
): EmergencyBrakeState {
  if (state === 'tripped') return 'tripped'
  if (!triggered) return state
  return state === 'released' ? 'armed' : 'tripped'
}

export function checkEmergencyBrake(state: EmergencyBrakeState): VetoCheck {
  if (state === 'tripped') {
    return { passed: false, veto: 'emergency-brake-tripped', reason: 'Emergency brake déclenché.' }
  }
  return { passed: true, veto: null, reason: 'Emergency brake non déclenché.' }
}
