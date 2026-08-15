// Validation des notifications + détection de données sensibles (pure).
// Aucun secret, clé, email ou identifiant brut ne peut être journalisé.

import { notificationEvents, notificationLevels } from './types'
import type { NotificationEvent, NotificationIntent, NotificationLevel } from './types'

const SENSITIVE_KEY_PATTERN =
  /(secret|token|password|passwd|credential|apikey|api[_-]?key|accesskey|access[_-]?key|privatekey|private[_-]?key)/i
const IDENTIFIER_PATTERN =
  /(email|phone|userid|user[_-]?id|accountid|account[_-]?id|address|fullname|full[_-]?name|clientid|client[_-]?id)/i
const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/

export function isSensitiveKey(name: string): boolean {
  return SENSITIVE_KEY_PATTERN.test(name) || IDENTIFIER_PATTERN.test(name)
}

export function containsSensitiveData(value: unknown): boolean {
  if (typeof value === 'string') {
    if (SENSITIVE_KEY_PATTERN.test(value)) return true
    if (EMAIL_PATTERN.test(value)) return true
    return false
  }
  if (Array.isArray(value)) {
    return value.some((entry) => containsSensitiveData(entry))
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (isSensitiveKey(key)) return true
      if (containsSensitiveData(entry)) return true
    }
  }
  return false
}

export type NotificationValidationIssue = {
  code: string
  message: string
  field: string
}

function issue(code: string, message: string, field: string): NotificationValidationIssue {
  return { code, message, field }
}

export function isNotificationEvent(value: string): value is NotificationEvent {
  return (notificationEvents as readonly string[]).includes(value)
}

export function isNotificationLevel(value: string): value is NotificationLevel {
  return (notificationLevels as readonly string[]).includes(value)
}

export function validateNotificationIntent(intent: NotificationIntent): NotificationValidationIssue[] {
  const issues: NotificationValidationIssue[] = []

  if (!isNotificationEvent(intent.event)) {
    issues.push(issue('unknown-event', 'Événement de notification inconnu.', 'event'))
  }
  if (!isNotificationLevel(intent.level)) {
    issues.push(issue('unknown-level', 'Niveau de notification inconnu.', 'level'))
  }
  if (!intent.summary.trim()) {
    issues.push(issue('empty-summary', 'Résumé de notification requis.', 'summary'))
  }
  if (containsSensitiveData(intent.summary)) {
    issues.push(issue('sensitive-summary', 'Résumé contenant des données sensibles.', 'summary'))
  }
  if (containsSensitiveData(intent.payload)) {
    issues.push(
      issue('sensitive-payload', 'Payload contenant des données sensibles (secrets, clés, emails, identifiants bruts).', 'payload'),
    )
  }

  return issues
}
