// Planification des notifications (pure, déterministe).
// Aucune émission externe : seule l'intention est journalisée.

import type { NotificationConfig, NotificationIntent, NotificationPlan } from './types'
import { validateNotificationIntent } from './validation'

export function planNotification(
  config: NotificationConfig,
  intent: NotificationIntent,
): NotificationPlan {
  const base = {
    event: intent.event,
    level: intent.level,
    executionAllowed: false as const,
  }

  if (!config.notificationsEnabled) {
    return {
      ...base,
      status: 'disabled',
      reason: 'Notifications désactivées (IRC_NOTIFICATIONS_ENABLED = false). Intention journalisée uniquement.',
    }
  }

  const issues = validateNotificationIntent(intent)
  if (issues.length > 0) {
    return {
      ...base,
      status: 'rejected',
      reason: `Notification rejetée : ${issues.map((item) => item.code).join(', ')}.`,
    }
  }

  return {
    ...base,
    status: 'logged',
    reason: 'Intention valide journalisée (aucune émission externe dans ce jalon).',
  }
}
