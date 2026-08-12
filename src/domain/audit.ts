import type { DataMode, ValidationIssue, ValidationReport } from './portfolio'
import type { ObservationQuality } from './observations'

export const auditActions = [
  'demo.view',
  'group.view',
  'role.view',
  'session.view',
  'observation.view',
  'portfolio.view',
  'snapshot.view',
  'allocation.view',
  'guardrail.view',
  'demo.stop',
  'demo.filter',
] as const
export type AuditAction = (typeof auditActions)[number]

export const auditResults = ['accepted', 'rejected', 'blocked', 'informational'] as const
export type AuditResult = (typeof auditResults)[number]

export type AuditEntityType =
  | 'demo'
  | 'group'
  | 'role'
  | 'session'
  | 'observation'
  | 'portfolio'
  | 'snapshot'
  | 'allocation'
  | 'guardrail'

export type AuditEvent = {
  id: string
  occurredAt: string
  actorId: string
  groupId?: string
  sessionId?: string
  action: string
  entityType: AuditEntityType
  entityId: string
  result: AuditResult
  reason?: string
  metadata: Record<string, string>
  source: string
  mode: DataMode
}

const allowedActions = new Set<string>(auditActions)
const allowedResults = new Set<string>(auditResults)
const allowedSources = new Set<string>(['synthetic', 'fixture', 'manual-test'])
const allowedModes = new Set<string>(['demo', 'test', 'observe'])
const sensitiveKey = /(secret|token|key|password|credential|api)/i

function issue(code: ValidationIssue['code'], message: string, field?: string): ValidationIssue {
  return { code, message, field }
}

function validDate(value: string) {
  return Boolean(value.trim()) && !Number.isNaN(Date.parse(value))
}

export function validateAuditEvent(event: AuditEvent): ValidationReport {
  const invalid: ValidationIssue[] = []
  const incomplete: ValidationIssue[] = []
  if (!event.id.trim()) invalid.push(issue('missing_id', 'Audit event id is required.', 'id'))
  if (!validDate(event.occurredAt)) invalid.push(issue('invalid_date', 'Audit event occurredAt is invalid.', 'occurredAt'))
  if (!event.actorId.trim()) invalid.push(issue('missing_field', 'Audit actorId is required.', 'actorId'))
  if (!event.entityId.trim()) invalid.push(issue('missing_field', 'Audit entityId is required.', 'entityId'))
  if (!event.action.trim()) invalid.push(issue('missing_field', 'Audit action is required.', 'action'))
  else if (!allowedActions.has(event.action)) invalid.push(issue('invalid_source', 'Audit action is not allowed.', 'action'))
  if (!allowedResults.has(event.result)) invalid.push(issue('invalid_quality', 'Audit result is not allowed.', 'result'))
  if (!allowedSources.has(event.source)) invalid.push(issue('invalid_source', 'Audit source is not allowed.', 'source'))
  if (!allowedModes.has(event.mode)) invalid.push(issue('invalid_mode', 'Audit mode is not allowed.', 'mode'))
  for (const key of Object.keys(event.metadata)) {
    if (sensitiveKey.test(key)) invalid.push(issue('sensitive_metadata', `Audit metadata key ${key} is not allowed.`, `metadata.${key}`))
  }
  if (!event.groupId && !event.sessionId) incomplete.push(issue('missing_field', 'Audit context is informationally incomplete.', 'groupId'))
  return {
    quality: invalid.length > 0 ? 'invalid' : incomplete.length > 0 ? 'incomplete' : 'valid',
    issues: [...invalid, ...incomplete],
  }
}

export type AuditLog = readonly AuditEvent[]

export function appendAuditEvent(log: AuditLog, event: AuditEvent): AuditLog {
  return [...log, event]
}

export function auditQuality(event: AuditEvent): ObservationQuality {
  return validateAuditEvent(event).quality
}
