import { describe, expect, test } from 'bun:test'
import {
  emergencyStopContract,
  getEmergencyReport,
  machinePairs,
  MACHINE_MAX_ORDERS,
  MACHINE_SELECTED_PAIRS,
} from '../src/lib/machine'

describe('Fonctionnement de la machine — contrat', () => {
  test('8 paires sélectionnées', () => {
    expect(MACHINE_SELECTED_PAIRS).toBe(8)
    expect(machinePairs).toHaveLength(8)
  })

  test('3 ordres maximum', () => {
    expect(MACHINE_MAX_ORDERS).toBe(3)
  })

  test('arrêt d’urgence désactivé en v1.0.0', () => {
    expect(emergencyStopContract.enabled).toBe(false)
    expect(emergencyStopContract.terminatesPositions).toBe(false)
    expect(emergencyStopContract.reportsAvailable).toBe(false)
  })

  test('aucun rapport d’urgence tant que l’arrêt n’est pas déclenché', () => {
    expect(getEmergencyReport()).toBeNull()
  })

  test('le chemin de rapport est relatif (pas d’URL absolue)', () => {
    expect(emergencyStopContract.reportsEndpoint).not.toMatch(/:\/\//)
  })
})
