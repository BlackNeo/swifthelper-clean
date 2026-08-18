import { describe, expect, test } from 'bun:test'
import {
  canStartFullControl,
  canSwitchMode,
  createEngineState,
  defaultEngineMode,
  engineModes,
  setEngineMode,
  startFullControl,
  stopFullControl,
} from '../src/lib/modes'

describe('Modes de fonctionnement — état initial', () => {
  test('le mode par défaut est « conseil »', () => {
    expect(defaultEngineMode).toBe('advice')
  })

  test('trois modes documentés', () => {
    expect(engineModes).toEqual(['inactive', 'advice', 'full_control'])
  })

  test('état initial : aucune exécution, garde-fous actifs', () => {
    const state = createEngineState()
    expect(state.mode).toBe('advice')
    expect(state.fullControlActive).toBe(false)
    expect(state.executionAllowed).toBe(false)
    expect(state.killSwitchActive).toBe(true)
    expect(state.riskVetoSovereign).toBe(true)
  })

  test('executionAllowed reste false dans tous les états produits', () => {
    for (const mode of engineModes) {
      expect(createEngineState(mode).executionAllowed).toBe(false)
    }
  })
})

describe('Changement de mode', () => {
  test('inactif et conseil sont accessibles par setEngineMode', () => {
    const base = createEngineState()
    const inactive = setEngineMode(base, 'inactive')
    expect(inactive.mode).toBe('inactive')
    expect(inactive.fullControlActive).toBe(false)
    const advice = setEngineMode(inactive, 'advice')
    expect(advice.mode).toBe('advice')
  })

  test('le passage en full_control est refusé par setEngineMode', () => {
    const base = createEngineState()
    expect(setEngineMode(base, 'full_control')).toBe(base)
  })

  test('canSwitchMode : admin et au-dessus', () => {
    expect(canSwitchMode('admin')).toBe(true)
    expect(canSwitchMode('super_admin')).toBe(true)
    expect(canSwitchMode('god_mode')).toBe(true)
    expect(canSwitchMode('pro')).toBe(false)
    expect(canSwitchMode('trader')).toBe(false)
    expect(canSwitchMode('viewer')).toBe(false)
  })
})

describe('Full-control (God Mode uniquement)', () => {
  test('le lancement est réservé à God Mode', () => {
    expect(canStartFullControl('god_mode')).toBe(true)
    expect(canStartFullControl('super_admin')).toBe(false)
    expect(canStartFullControl('admin')).toBe(false)
    expect(canStartFullControl('pro')).toBe(false)
  })

  test('startFullControl : God Mode uniquement, sans exécution', () => {
    const base = createEngineState()
    const result = startFullControl(base, 'god_mode')
    expect(result.ok).toBe(true)
    expect(result.state.mode).toBe('full_control')
    expect(result.state.fullControlActive).toBe(true)
    expect(result.state.executionAllowed).toBe(false)
    expect(result.state.killSwitchActive).toBe(true)
  })

  test('les autres rôles sont refusés (forbidden), état inchangé', () => {
    const base = createEngineState()
    for (const role of ['super_admin', 'admin', 'pro', 'trader', 'viewer'] as const) {
      const result = startFullControl(base, role)
      expect(result.ok).toBe(false)
      expect(result.error).toBe('forbidden')
      expect(result.state).toBe(base)
    }
  })

  test('stopFullControl : retour au mode conseil, God Mode uniquement', () => {
    const running = startFullControl(createEngineState(), 'god_mode').state
    const stopped = stopFullControl(running, 'god_mode')
    expect(stopped.ok).toBe(true)
    expect(stopped.state.mode).toBe('advice')
    expect(stopped.state.fullControlActive).toBe(false)
    expect(stopFullControl(running, 'pro').ok).toBe(false)
  })
})
