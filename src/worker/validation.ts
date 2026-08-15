// Validation du worker (pure, déterministe, fail-closed).
// Un kind inconnu ou un payload sensible est rejeté ; aucun défaut n'est inventé.

import { containsSensitiveData } from '../notifications/validation'
import type { WorkerConfig, WorkerJob } from './types'

export type WorkerValidationIssue = {
  code: string
  message: string
  field: string
}

function issue(code: string, message: string, field: string): WorkerValidationIssue {
  return { code, message, field }
}

export function validateWorkerConfig(config: WorkerConfig): WorkerValidationIssue[] {
  const issues: WorkerValidationIssue[] = []

  if (config.timeoutMs === null) {
    issues.push(issue('timeout-not-validated', 'Timeout non validé (paramètre obligatoire pending).', 'timeoutMs'))
  } else if (!Number.isFinite(config.timeoutMs) || config.timeoutMs <= 0) {
    issues.push(issue('invalid-timeout', 'Timeout invalide (doit être un nombre fini strictement positif).', 'timeoutMs'))
  }

  if (config.maxRetries === null) {
    issues.push(issue('retries-not-validated', 'Politique de retry non validée (paramètre obligatoire pending).', 'maxRetries'))
  } else if (!Number.isInteger(config.maxRetries) || config.maxRetries < 0) {
    issues.push(issue('invalid-retries', 'Nombre de retries invalide (doit être un entier >= 0).', 'maxRetries'))
  }

  if (config.retryBackoffMs === null) {
    issues.push(issue('backoff-not-validated', 'Backoff non validé (paramètre obligatoire pending).', 'retryBackoffMs'))
  } else if (!Number.isFinite(config.retryBackoffMs) || config.retryBackoffMs < 0) {
    issues.push(issue('invalid-backoff', 'Backoff invalide (doit être un nombre fini >= 0).', 'retryBackoffMs'))
  }

  if (config.allowedKinds.length === 0) {
    issues.push(issue('empty-allowed-kinds', 'Aucun kind autorisé (liste vide).', 'allowedKinds'))
  }

  return issues
}

export function validateWorkerJob(config: WorkerConfig, job: WorkerJob): WorkerValidationIssue[] {
  const issues: WorkerValidationIssue[] = []

  if (!job.jobId.trim()) {
    issues.push(issue('missing-job-id', 'Identifiant de job requis.', 'jobId'))
  }

  if (!config.allowedKinds.includes(job.kind)) {
    issues.push(issue('unknown-kind', 'Kind de job inconnu (fail-closed).', 'kind'))
  }

  if (containsSensitiveData(job.payload)) {
    issues.push(
      issue('sensitive-payload', 'Payload contenant des données sensibles (secrets, clés, emails, identifiants bruts).', 'payload'),
    )
  }

  return issues
}
