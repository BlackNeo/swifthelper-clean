// Planification de jobs (pure, déterministe, fail-closed).
// Ne démarre jamais un job : produit uniquement queued | cancelled | failed.

import type { WorkerConfig, WorkerJob, WorkerJobPlan } from './types'
import { validateWorkerConfig, validateWorkerJob } from './validation'

export function planWorkerJob(
  config: WorkerConfig,
  job: WorkerJob,
  seenJobIds: ReadonlySet<string> = new Set(),
): WorkerJobPlan {
  const base = { jobId: job.jobId, kind: job.kind, executionAllowed: false as const }

  if (!config.workerEnabled) {
    return {
      ...base,
      state: 'cancelled',
      reason: 'Worker désactivé : aucun démarrage automatique.',
    }
  }

  if (config.killSwitchActive) {
    return {
      ...base,
      state: 'cancelled',
      reason: 'Kill-switch actif : aucun job exécuté.',
    }
  }

  if (seenJobIds.has(job.jobId)) {
    return {
      ...base,
      state: 'cancelled',
      reason: 'Doublon de job rejeté (idempotence).',
    }
  }

  const configIssues = validateWorkerConfig(config)
  if (configIssues.length > 0) {
    return {
      ...base,
      state: 'failed',
      reason: `Configuration invalide ou pending : ${configIssues.map((item) => item.code).join(', ')}.`,
    }
  }

  const jobIssues = validateWorkerJob(config, job)
  if (jobIssues.length > 0) {
    return {
      ...base,
      state: 'failed',
      reason: `Job invalide : ${jobIssues.map((item) => item.code).join(', ')}.`,
    }
  }

  return {
    ...base,
    state: 'queued',
    reason: 'Job accepté en file d’attente (non exécuté).',
  }
}

// Machine à états pure : une transition vers `running` requiert une action
// explicite `start`. Rien n'est exécuté automatiquement.
export type WorkerJobTransition = 'start' | 'complete' | 'fail' | 'cancel'

export function transitionWorkerJob(job: WorkerJob, action: WorkerJobTransition): WorkerJob {
  switch (action) {
    case 'start':
      return job.state === 'queued' ? { ...job, state: 'running' } : job
    case 'complete':
      return job.state === 'running' ? { ...job, state: 'completed' } : job
    case 'fail':
      return job.state === 'running' || job.state === 'queued' ? { ...job, state: 'failed' } : job
    case 'cancel':
      return job.state === 'queued' || job.state === 'running' ? { ...job, state: 'cancelled' } : job
  }
}
