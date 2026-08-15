// Notifications — contrats purs (préparation Sprint 11).
// IRC_NOTIFICATIONS_ENABLED reste false : seule l'intention est journalisée.

export const notificationLevels = ['info', 'warning', 'critical'] as const
export type NotificationLevel = (typeof notificationLevels)[number]

export const notificationEvents = [
  'risk.veto',
  'risk.emergency-brake',
  'scheduler.skipped',
  'worker.failed',
  'export.ready',
] as const
export type NotificationEvent = (typeof notificationEvents)[number]

export type NotificationConfig = {
  /** IRC_NOTIFICATIONS_ENABLED — false par défaut, jamais activé ici. */
  notificationsEnabled: boolean
}

export const DEFAULT_NOTIFICATION_CONFIG: NotificationConfig = {
  notificationsEnabled: false,
}

export type NotificationIntent = {
  event: NotificationEvent
  level: NotificationLevel
  summary: string
  payload: unknown
}

export type NotificationPlanStatus = 'disabled' | 'rejected' | 'logged'

export type NotificationPlan = {
  event: NotificationEvent
  level: NotificationLevel
  status: NotificationPlanStatus
  reason: string
  executionAllowed: false
}
