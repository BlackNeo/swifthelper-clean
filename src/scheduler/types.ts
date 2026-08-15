// Scheduler — contrats purs (préparation Sprint 11, aucune exécution).
// Aucun scheduler ne démarre : ce module produit uniquement des plans explicables.
// IRC_SCHEDULER_ENABLED et IRC_EMERGENCY_BRAKE_ENABLED restent false par défaut.

export type SchedulerPlanStatus = 'disabled' | 'no-op' | 'planned'

export type SchedulerConfig = {
  /** IRC_SCHEDULER_ENABLED — false par défaut, jamais activé ici. */
  schedulerEnabled: boolean
  /** IRC_EMERGENCY_BRAKE_ENABLED — false par défaut (armement auto désactivé). */
  emergencyBrakeEnabled: boolean
  /** Kill-switch S09 : actif par défaut. */
  killSwitchActive: boolean
  /** Fréquence de cycle théorique — pending (source absente du dépôt). */
  frequencyMs: number | null
  /** Fenêtre exacte de calcul — pending. */
  windowMs: number | null
  /** Nombre maximal de cycles par run — pending. */
  maxCyclesPerRun: number | null
}

export const DEFAULT_SCHEDULER_CONFIG: SchedulerConfig = {
  schedulerEnabled: false,
  emergencyBrakeEnabled: false,
  killSwitchActive: true,
  frequencyMs: null,
  windowMs: null,
  maxCyclesPerRun: null,
}

export type SchedulerCycle = {
  cycleId: string
  scheduledAt: string
}

export type SchedulerPlan = {
  cycleId: string
  scheduledAt: string
  status: SchedulerPlanStatus
  reason: string
  nextRunAt: string | null
  executionAllowed: false
}
