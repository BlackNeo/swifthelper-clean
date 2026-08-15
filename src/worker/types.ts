// Worker — contrats purs (préparation Sprint 11, aucune exécution automatique).
// Les jobs ne démarrent jamais seuls : ce module planifie et valide uniquement.

export const workerJobStates = ['queued', 'running', 'completed', 'failed', 'cancelled'] as const
export type WorkerJobState = (typeof workerJobStates)[number]

export type WorkerConfig = {
  /** Défensif : aucun démarrage automatique (false par défaut). */
  workerEnabled: boolean
  /** Kill-switch S09 : actif par défaut. */
  killSwitchActive: boolean
  /** Timeout théorique d'un job — pending (source absente du dépôt). */
  timeoutMs: number | null
  /** Nombre maximal de retries — pending. */
  maxRetries: number | null
  /** Backoff entre retries — pending. */
  retryBackoffMs: number | null
  /** Kinds connus et autorisés ; un kind inconnu est rejeté (fail-closed). */
  allowedKinds: readonly string[]
}

export const DEFAULT_WORKER_CONFIG: WorkerConfig = {
  workerEnabled: false,
  killSwitchActive: true,
  timeoutMs: null,
  maxRetries: null,
  retryBackoffMs: null,
  allowedKinds: [],
}

export type WorkerJob = {
  jobId: string
  kind: string
  state: WorkerJobState
  payload: unknown
  attempts: number
}

export type WorkerJobPlanState = 'queued' | 'cancelled' | 'failed'

export type WorkerJobPlan = {
  jobId: string
  kind: string
  state: WorkerJobPlanState
  reason: string
  executionAllowed: false
}
