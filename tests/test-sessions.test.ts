import { describe, expect, test } from 'bun:test'
import {
  canManageTestSessions,
  createTestSession,
  emergencyStopTestSession,
  pauseTestSession,
  resumeTestSession,
  startTestSession,
  stopTestSession,
} from '../src/lib/test-sessions'
import { MACHINE_MAX_ORDERS } from '../src/lib/machine'

describe('canManageTestSessions — God Mode uniquement', () => {
  test('seul god_mode gère les sessions de test', () => {
    expect(canManageTestSessions('god_mode')).toBe(true)
    expect(canManageTestSessions('super_admin')).toBe(false)
    expect(canManageTestSessions('admin')).toBe(false)
    expect(canManageTestSessions('pro')).toBe(false)
    expect(canManageTestSessions('trader')).toBe(false)
    expect(canManageTestSessions('viewer')).toBe(false)
  })
})

describe('createTestSession — contrat et garde-fous', () => {
  test('session créée avec identifiant séquentiel et garde-fous invariants', () => {
    const session = createTestSession(1)
    expect(session.id).toBe('TEST-001')
    expect(session.status).toBe('created')
    expect(session.mode).toBe('full_control')
    expect(session.executionAllowed).toBe(false)
    expect(session.killSwitchActive).toBe(true)
    expect(session.riskVetoSovereign).toBe(true)
    expect(session.paperTradingOnly).toBe(true)
    expect(session.privateNetwork).toBe(false)
    expect(session.maxParallelTrades).toBe(MACHINE_MAX_ORDERS)
    expect(session.metrics.synthetic).toBe(false)
    expect(session.emergencyStop.positionsTerminated).toBe(false)
    expect(session.emergencyStop.reportsAvailable).toBe(false)
  })

  test('sources de données = API publiques documentées, statut disabled', () => {
    const session = createTestSession(2)
    expect(session.dataSources).toEqual(['binance', 'coingecko', 'alphavantage'])
    expect(session.apiStatus).toBe('disabled')
  })

  test('déterministe : deux créations au même rang sont strictement égales', () => {
    expect(createTestSession(7)).toEqual(createTestSession(7))
  })
})

describe('transitions d’état', () => {
  test('cycle complet created → running → paused → running → stopped', () => {
    const role = 'god_mode'
    let session = createTestSession(1)
    session = startTestSession(session, role).session
    expect(session.status).toBe('running')
    session = pauseTestSession(session, role).session
    expect(session.status).toBe('paused')
    session = resumeTestSession(session, role).session
    expect(session.status).toBe('running')
    session = stopTestSession(session, role).session
    expect(session.status).toBe('stopped')
  })

  test('transitions invalides refusées (fail-closed)', () => {
    const role = 'god_mode'
    const created = createTestSession(1)
    expect(startTestSession(created, role).ok).toBe(true)
    // stop sur une session créée : refusé.
    expect(stopTestSession(created, role).ok).toBe(false)
    // pause sur une session créée : refusé.
    expect(pauseTestSession(created, role).ok).toBe(false)

    const running = startTestSession(created, role).session
    // démarrer une session déjà en cours : refusé.
    expect(startTestSession(running, role).ok).toBe(false)
    // reprendre une session en cours : refusé.
    expect(resumeTestSession(running, role).ok).toBe(false)
  })

  test('arrêt d’urgence terminal : aucune transition ensuite', () => {
    const role = 'god_mode'
    const running = startTestSession(createTestSession(1), role).session
    const stopped = emergencyStopTestSession(running, role)
    expect(stopped.ok).toBe(true)
    expect(stopped.session.status).toBe('emergency_stopped')
    expect(emergencyStopTestSession(stopped.session, role).ok).toBe(false)
    expect(stopTestSession(stopped.session, role).ok).toBe(false)
  })
})

describe('rôle-gating des actions', () => {
  test('toute action est refusée hors God Mode', () => {
    const session = createTestSession(1)
    for (const role of ['super_admin', 'admin', 'pro', 'trader', 'viewer'] as const) {
      expect(startTestSession(session, role).ok).toBe(false)
      expect(emergencyStopTestSession(session, role).ok).toBe(false)
    }
  })
})
