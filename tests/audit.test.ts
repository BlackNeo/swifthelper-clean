// Sprint 15 — Phase 3 : tests de robustesse du journal d'audit.
// validateAuditEvent / appendAuditEvent / auditQuality sont purs : local,
// déterministe, sans écriture, sans réseau et sans horloge.

import { describe, expect, test } from 'bun:test'
import {
  appendAuditEvent,
  auditActions,
  auditQuality,
  auditResults,
  validateAuditEvent,
  type AuditEvent,
} from '../src/domain/audit'

function validEvent(overrides: Partial<AuditEvent> = {}): AuditEvent {
  return {
    id: 'audit-001',
    occurredAt: '2026-08-01T00:00:00.000Z',
    actorId: 'user-001',
    groupId: 'group-alpha',
    sessionId: 'session-demo-active',
    action: 'demo.view',
    entityType: 'demo',
    entityId: 'demo-1',
    result: 'accepted',
    metadata: { mode: 'demo' },
    source: 'fixture',
    mode: 'demo',
    ...overrides,
  }
}

describe('Journal d’audit — validation des événements', () => {
  test('événement complet valide → valid, aucune issue', () => {
    const report = validateAuditEvent(validEvent())
    expect(report.quality).toBe('valid')
    expect(report.issues).toEqual([])
  })

  test('id manquant → invalid (missing_id)', () => {
    const report = validateAuditEvent(validEvent({ id: '  ' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'missing_id')).toBe(true)
  })

  test('actorId manquant → invalid (missing_field)', () => {
    const report = validateAuditEvent(validEvent({ actorId: '' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'missing_field')).toBe(true)
  })

  test('entityId manquant → invalid (missing_field)', () => {
    const report = validateAuditEvent(validEvent({ entityId: '' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'missing_field')).toBe(true)
  })

  test('date invalide → invalid (invalid_date)', () => {
    const report = validateAuditEvent(validEvent({ occurredAt: 'not-a-date' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'invalid_date')).toBe(true)
  })

  test('action inconnue → invalid (invalid_source)', () => {
    const report = validateAuditEvent(validEvent({ action: 'unknown.action' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'invalid_source')).toBe(true)
  })

  test('result inconnu → invalid (invalid_quality)', () => {
    const report = validateAuditEvent(validEvent({ result: 'maybe' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'invalid_quality')).toBe(true)
  })

  test('source inconnue → invalid (invalid_source)', () => {
    const report = validateAuditEvent(validEvent({ source: 'live' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'invalid_source')).toBe(true)
  })

  test('mode inconnu → invalid (invalid_mode)', () => {
    const report = validateAuditEvent(validEvent({ mode: 'live' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'invalid_mode')).toBe(true)
  })

  test('action provider sans providerId → invalid (missing_field)', () => {
    const report = validateAuditEvent(validEvent({ action: 'provider_selected' }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'missing_field')).toBe(true)
  })

  test('providerId non autorisé → invalid (invalid_source)', () => {
    const report = validateAuditEvent(
      validEvent({ action: 'provider_selected', providerId: 'kraken' }),
    )
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'invalid_source')).toBe(true)
  })

  test('clé de métadonnée sensible → invalid (sensitive_metadata)', () => {
    const report = validateAuditEvent(validEvent({ metadata: { secretNote: 'x' } }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'sensitive_metadata')).toBe(true)
  })

  test('clé de métadonnée apiKey/token → invalid (sensitive_metadata)', () => {
    const report = validateAuditEvent(validEvent({ metadata: { apiKey: 'x' } }))
    expect(report.quality).toBe('invalid')
    expect(report.issues.some((issue) => issue.code === 'sensitive_metadata')).toBe(true)
  })

  test('ni groupId ni sessionId → incomplete, jamais invalid', () => {
    const report = validateAuditEvent(
      validEvent({ groupId: undefined, sessionId: undefined }),
    )
    expect(report.quality).toBe('incomplete')
    expect(report.issues.some((issue) => issue.code === 'missing_field')).toBe(true)
  })

  test('auditActions expose les actions autorisées (dont les 5 provider)', () => {
    expect(auditActions).toContain('demo.view')
    expect(auditActions).toContain('guardrail.view')
    expect(auditActions).toContain('provider_selected')
    expect(auditActions).toContain('provider_disabled')
    expect(auditActions).toContain('provider_status_checked')
    expect(auditActions).toContain('provider_observation_received')
    expect(auditActions).toContain('provider_error')
  })

  test('auditResults expose exactement les 4 résultats', () => {
    expect(auditResults).toEqual(['accepted', 'rejected', 'blocked', 'informational'])
  })

  test('auditQuality délègue à validateAuditEvent', () => {
    expect(auditQuality(validEvent())).toBe('valid')
    expect(auditQuality(validEvent({ id: '' }))).toBe('invalid')
  })
})

describe('Journal d’audit — append-only', () => {
  test('appendAuditEvent ajoute sans muter le journal initial', () => {
    const first = validEvent({ id: 'audit-001' })
    const second = validEvent({ id: 'audit-002' })
    const initialLog = [first]

    const nextLog = appendAuditEvent(initialLog, second)

    expect(nextLog).toHaveLength(2)
    expect(initialLog).toHaveLength(1)
    expect(initialLog[0]).toBe(first)
    expect(nextLog[0]).toBe(first)
    expect(nextLog[1]).toBe(second)
    // L'ajout est non destructif : aucun élément partagé n'est réécrit.
    expect(nextLog).not.toBe(initialLog)
  })
})
