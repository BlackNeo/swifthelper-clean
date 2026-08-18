// Modes de fonctionnement du moteur — pur, sans réseau, sans aléa, sans exécution.
//
// Trois modes : `inactive` (moteur arrêté), `advice` (conseils uniquement,
// mode par défaut), `full_control` (le moteur passe lui-même ses ordres).
//
// Garde-fou v1.0.0 : `executionAllowed` reste littéralement `false` partout.
// Le mode `full_control` est une simulation locale de session de test (aucun
// ordre réel) : un environnement live autorisé serait requis pour toute
// exécution réelle — décision humaine distincte, hors périmètre.

import { requireRole, type UserRole } from './users'

export const engineModes = ['inactive', 'advice', 'full_control'] as const
export type EngineMode = (typeof engineModes)[number]

export const defaultEngineMode: EngineMode = 'advice'

export type EngineState = {
  mode: EngineMode
  fullControlActive: boolean
  executionAllowed: false
  killSwitchActive: true
  riskVetoSovereign: true
}

export function createEngineState(mode: EngineMode = defaultEngineMode): EngineState {
  return {
    mode,
    fullControlActive: mode === 'full_control',
    executionAllowed: false,
    killSwitchActive: true,
    riskVetoSovereign: true,
  }
}

// Changer de mode (inactif / conseil) : Admin et au-dessus.
export function canSwitchMode(role: UserRole): boolean {
  return requireRole(role, 'admin')
}

// Le lancement du full-control est réservé à God Mode (sessions de test).
export function canStartFullControl(role: UserRole): boolean {
  return role === 'god_mode'
}

export function setEngineMode(state: EngineState, mode: EngineMode): EngineState {
  if (mode === 'full_control') {
    // Le passage en full_control passe obligatoirement par startFullControl.
    return state
  }
  return { ...state, mode, fullControlActive: false }
}

export type ModeResult = {
  ok: boolean
  state: EngineState
  error?: string
}

// « Endpoints » POST /engine/full-control/start et /stop (God Mode uniquement),
// exprimés en fonctions pures locales : aucune exécution, aucun réseau.
export function startFullControl(state: EngineState, role: UserRole): ModeResult {
  if (!canStartFullControl(role)) {
    return { ok: false, state, error: 'forbidden' }
  }
  return {
    ok: true,
    state: { ...state, mode: 'full_control', fullControlActive: true },
  }
}

export function stopFullControl(state: EngineState, role: UserRole): ModeResult {
  if (!canStartFullControl(role)) {
    return { ok: false, state, error: 'forbidden' }
  }
  return {
    ok: true,
    state: { ...state, mode: 'advice', fullControlActive: false },
  }
}
