// Planification de cycles (pure, déterministe, paper-only).
// Produit un plan explicable ; ne démarre jamais un scheduler ni n'exécute d'ordre.

import type { SchedulerConfig, SchedulerCycle, SchedulerPlan } from './types'
import { validateSchedulerConfig } from './validation'

export function planSchedulerCycle(
  config: SchedulerConfig,
  cycleId: string,
  scheduledAt: string,
): SchedulerPlan {
  const base = { cycleId, scheduledAt, executionAllowed: false as const }

  if (!config.schedulerEnabled) {
    return {
      ...base,
      status: 'disabled',
      reason: 'Scheduler désactivé (IRC_SCHEDULER_ENABLED = false).',
      nextRunAt: null,
    }
  }

  if (config.killSwitchActive) {
    return {
      ...base,
      status: 'disabled',
      reason: 'Kill-switch actif : aucune planification.',
      nextRunAt: null,
    }
  }

  const issues = validateSchedulerConfig(config)
  if (issues.length > 0) {
    return {
      ...base,
      status: 'no-op',
      reason: `Configuration invalide ou pending : ${issues.map((item) => item.code).join(', ')}.`,
      nextRunAt: null,
    }
  }

  const nextRunAt = new Date(Date.parse(scheduledAt) + (config.frequencyMs as number)).toISOString()
  return {
    ...base,
    status: 'planned',
    reason: 'Cycle planifié en paper-only (aucune exécution, aucun ordre).',
    nextRunAt,
  }
}

// Planifie une liste de cycles en dédupliquant par cycleId (idempotence) :
// rejouer un même cycleId ne produit jamais un second run effectif.
export function planSchedulerCycles(
  config: SchedulerConfig,
  cycles: readonly SchedulerCycle[],
): SchedulerPlan[] {
  const seen = new Set<string>()
  const plans: SchedulerPlan[] = []

  for (const cycle of cycles) {
    if (seen.has(cycle.cycleId)) {
      plans.push({
        cycleId: cycle.cycleId,
        scheduledAt: cycle.scheduledAt,
        status: 'disabled',
        reason: 'Cycle en double ignoré (idempotence).',
        nextRunAt: null,
        executionAllowed: false,
      })
      continue
    }
    seen.add(cycle.cycleId)
    plans.push(planSchedulerCycle(config, cycle.cycleId, cycle.scheduledAt))
  }

  return plans
}
