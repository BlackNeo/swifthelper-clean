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

export function createPaperEvent(
  type: PaperEventType,
  positionId: string | null,
  occurredAt: string,
  reason: string,
): PaperEvent {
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
