// Journalisation des événements paper (intention uniquement, sans donnée sensible).
// Réutilise la détection de données sensibles du Sprint 11.

import { containsSensitiveData } from '../notifications/validation'
import { deterministicId } from './identifiers'

export const paperEventTypes = [
  'paper-plan-created',
  'paper-plan-rejected',
  'paper-position-opened',
  'paper-position-updated',
  'paper-position-closed',
  'paper-stop-triggered',
  'paper-take-profit-triggered',
  'paper-risk-blocked',
  'paper-kill-switch-blocked',
] as const
export type PaperEventType = (typeof paperEventTypes)[number]

export type PaperEvent = {
  id: string
  type: PaperEventType
  positionId: string | null
  occurredAt: string
  reason: string
  executionAllowed: false
}

export type PaperEventLog = readonly PaperEvent[]

// Format ISO 8601 complet : YYYY-MM-DDTHH:mm:ss(.fraction)?(Z|±HH:mm).
const ISO8601_STRICT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/

export type PaperEventInputIssue = 'invalid-type' | 'missing-date' | 'invalid-date'

// Validation runtime fail-closed (Sprint 16) : aucune exception, aucun
// timestamp généré, aucun fallback dynamique.
export function validatePaperEventInput(
  type: unknown,
  occurredAt: unknown,
): PaperEventInputIssue[] {
  const issues: PaperEventInputIssue[] = []
  if (typeof type !== 'string' || !(paperEventTypes as readonly unknown[]).includes(type)) {
    issues.push('invalid-type')
  }
  if (typeof occurredAt !== 'string' || occurredAt.trim() === '') {
    issues.push('missing-date')
  } else if (
    !ISO8601_STRICT.test(occurredAt) ||
    Number.isNaN(new Date(occurredAt).getTime())
  ) {
    issues.push('invalid-date')
  }
  return issues
}

export function createPaperEvent(
  type: PaperEventType,
  positionId: string | null,
  occurredAt: string,
  reason: string,
): PaperEvent | null {
  if (validatePaperEventInput(type, occurredAt).length > 0) {
    return null
  }
  // Aucune donnée sensible ne peut être journalisée : une raison sensible est
  // remplacée par un placeholder déterministe.
  const safeReason = containsSensitiveData(reason) ? 'reason-sanitized' : reason
  return {
    id: deterministicId(['event', type, positionId ?? '', occurredAt, safeReason]),
    type,
    positionId,
    occurredAt,
    reason: safeReason,
    executionAllowed: false,
  }
}

export function appendPaperEvent(log: PaperEventLog, event: PaperEvent): PaperEventLog {
  return [...log, event]
}
