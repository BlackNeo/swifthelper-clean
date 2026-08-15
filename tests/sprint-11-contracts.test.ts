import { describe, expect, test } from 'bun:test'
import { DEFAULT_SCHEDULER_CONFIG, type SchedulerConfig } from '../src/scheduler/types'
import { planSchedulerCycle, planSchedulerCycles } from '../src/scheduler/cycle-plan'
import { DEFAULT_WORKER_CONFIG, type WorkerConfig, type WorkerJob } from '../src/worker/types'
import { planWorkerJob, transitionWorkerJob } from '../src/worker/job-plan'
import { DEFAULT_NOTIFICATION_CONFIG, type NotificationIntent } from '../src/notifications/types'
import { planNotification } from '../src/notifications/notification-plan'
import {
  DEFAULT_EXPORT_CONFIG,
  type ExportRequest,
  type ExportSchema,
} from '../src/exports/types'
import { planExport } from '../src/exports/export-plan'

// --- Fixtures ---

const validSchedulerConfig: SchedulerConfig = {
  schedulerEnabled: true,
  emergencyBrakeEnabled: false,
  killSwitchActive: false,
  frequencyMs: 60_000,
  windowMs: 86_400_000,
  maxCyclesPerRun: 3,
}

const validWorkerConfig: WorkerConfig = {
  workerEnabled: true,
  killSwitchActive: false,
  timeoutMs: 5_000,
  maxRetries: 2,
  retryBackoffMs: 1_000,
  allowedKinds: ['paper-cycle'],
}

const validJob: WorkerJob = {
  jobId: 'job-1',
  kind: 'paper-cycle',
  state: 'queued',
  payload: { symbol: 'BTC/USDT', score: 72 },
  attempts: 0,
}

const validIntent: NotificationIntent = {
  event: 'risk.veto',
  level: 'warning',
  summary: 'Veto kill-switch émis.',
  payload: { veto: 'kill-switch-active' },
}

const validSchema: ExportSchema = {
  name: 'paper-summary',
  version: '1',
  columns: ['strategy', 'count', 'avgScore'],
}

const validExportRequest: ExportRequest = {
  mode: 'manual',
  schema: validSchema,
  rows: [{ strategy: 'trend-follow', count: 4, avgScore: 71.5 }],
}

const scheduledAt = '2026-08-15T00:00:00.000Z'

// --- 1. Scheduler disabled ---

describe('Scheduler — contrat de cycle', () => {
  test('scheduler disabled : IRC_SCHEDULER_ENABLED false → disabled', () => {
    const plan = planSchedulerCycle(DEFAULT_SCHEDULER_CONFIG, 'c1', scheduledAt)
    expect(plan.status).toBe('disabled')
    expect(plan.reason).toContain('IRC_SCHEDULER_ENABLED')
    expect(plan.nextRunAt).toBeNull()
  })

  test('scheduler avec config pending → no-op (raison explicite)', () => {
    const plan = planSchedulerCycle({ ...validSchedulerConfig, frequencyMs: null }, 'c1', scheduledAt)
    expect(plan.status).toBe('no-op')
    expect(plan.reason).toContain('frequency-not-validated')
    expect(plan.nextRunAt).toBeNull()
  })

  test('scheduler valide → planned (paper-only, jamais exécuté)', () => {
    const plan = planSchedulerCycle(validSchedulerConfig, 'c1', scheduledAt)
    expect(plan.status).toBe('planned')
    expect(plan.nextRunAt).not.toBeNull()
  })

  test('idempotence : rejouer le même cycle ne produit pas de double planification', () => {
    const plans = planSchedulerCycles(validSchedulerConfig, [
      { cycleId: 'c1', scheduledAt },
      { cycleId: 'c1', scheduledAt },
      { cycleId: 'c2', scheduledAt },
    ])
    const plannedC1 = plans.filter((plan) => plan.cycleId === 'c1' && plan.status === 'planned')
    expect(plannedC1).toHaveLength(1)
    const duplicate = plans.find((plan) => plan.cycleId === 'c1' && plan.status === 'disabled')
    expect(duplicate?.reason).toContain('double')
  })

  test('idempotence : mêmes entrées → même plan (déterminisme)', () => {
    const a = planSchedulerCycle(validSchedulerConfig, 'c1', scheduledAt)
    const b = planSchedulerCycle(validSchedulerConfig, 'c1', scheduledAt)
    expect(a).toEqual(b)
  })
})

// --- 2. Worker non démarré ---

describe('Worker — contrat de job', () => {
  test('worker non démarré : aucun job ne passe à running automatiquement', () => {
    const plan = planWorkerJob(DEFAULT_WORKER_CONFIG, validJob)
    expect(plan.state).toBe('cancelled')
    expect(plan.state).not.toBe('running')
  })

  test('worker : transition vers running requiert un start explicite', () => {
    const completedWithoutStart = transitionWorkerJob({ ...validJob, state: 'queued' }, 'complete')
    expect(completedWithoutStart.state).toBe('queued')
    const started = transitionWorkerJob({ ...validJob, state: 'queued' }, 'start')
    expect(started.state).toBe('running')
  })

  test('worker : kind inconnu rejeté (fail-closed)', () => {
    const plan = planWorkerJob(validWorkerConfig, { ...validJob, kind: 'inconnu' })
    expect(plan.state).toBe('failed')
    expect(plan.reason).toContain('unknown-kind')
  })

  test('doublon de job rejeté (idempotence)', () => {
    const plan = planWorkerJob(validWorkerConfig, validJob, new Set(['job-1']))
    expect(plan.state).toBe('cancelled')
    expect(plan.reason).toContain('Doublon')
  })

  test('worker : config pending → failed (fail-closed)', () => {
    const plan = planWorkerJob({ ...validWorkerConfig, timeoutMs: null }, validJob)
    expect(plan.state).toBe('failed')
    expect(plan.reason).toContain('timeout-not-validated')
  })

  test('données sensibles rejetées dans les payloads worker', () => {
    const plan = planWorkerJob(validWorkerConfig, { ...validJob, payload: { apiKey: 'sk-live-123' } })
    expect(plan.state).toBe('failed')
    expect(plan.reason).toContain('sensitive-payload')
  })
})

// --- 3. Notifications ---

describe('Notifications — contrat', () => {
  test('notification disabled : IRC_NOTIFICATIONS_ENABLED false → disabled', () => {
    const plan = planNotification(DEFAULT_NOTIFICATION_CONFIG, validIntent)
    expect(plan.status).toBe('disabled')
    expect(plan.reason).toContain('IRC_NOTIFICATIONS_ENABLED')
  })

  test('notification valide (flag true) → logged, aucune émission externe', () => {
    const plan = planNotification({ notificationsEnabled: true }, validIntent)
    expect(plan.status).toBe('logged')
  })

  test('données sensibles rejetées dans les notifications', () => {
    const plan = planNotification({ notificationsEnabled: true }, {
      ...validIntent,
      payload: { email: 'user@example.com' },
    })
    expect(plan.status).toBe('rejected')
    expect(plan.reason).toContain('sensitive-payload')
  })
})

// --- 4. Exports ---

describe('Exports — contrat', () => {
  test('export sans données sensibles → ready', () => {
    const plan = planExport({ nightlyExportEnabled: false, killSwitchActive: false }, validExportRequest)
    expect(plan.status).toBe('ready')
  })

  test('export avec données sensibles rejeté', () => {
    const plan = planExport({ nightlyExportEnabled: false, killSwitchActive: false }, {
      ...validExportRequest,
      rows: [{ strategy: 'user@example.com', count: 1, avgScore: 10 }],
    })
    expect(plan.status).toBe('rejected')
    expect(plan.reason).toContain('sensitive-value')
  })

  test('export avec colonne sensible rejeté', () => {
    const plan = planExport({ nightlyExportEnabled: false, killSwitchActive: false }, {
      mode: 'manual',
      schema: { name: 'bad', version: '1', columns: ['email', 'count'] },
      rows: [],
    })
    expect(plan.status).toBe('rejected')
    expect(plan.reason).toContain('sensitive-column')
  })

  test('nightly disabled : ML_EXPORT_NIGHTLY_ENABLED false → disabled', () => {
    const plan = planExport(DEFAULT_EXPORT_CONFIG, { ...validExportRequest, mode: 'nightly' })
    expect(plan.status).toBe('disabled')
    expect(plan.reason).toContain('ML_EXPORT_NIGHTLY_ENABLED')
  })

  test('export sans schéma → rejected (pending)', () => {
    const plan = planExport({ nightlyExportEnabled: false, killSwitchActive: false }, {
      mode: 'manual',
      schema: null,
      rows: [],
    })
    expect(plan.status).toBe('rejected')
    expect(plan.reason).toContain('pending')
  })
})

// --- 5. Flags, kill-switch, executionAllowed ---

describe('Flags et garde-fous', () => {
  test('flags false par défaut', () => {
    expect(DEFAULT_SCHEDULER_CONFIG.schedulerEnabled).toBe(false)
    expect(DEFAULT_SCHEDULER_CONFIG.emergencyBrakeEnabled).toBe(false)
    expect(DEFAULT_NOTIFICATION_CONFIG.notificationsEnabled).toBe(false)
    expect(DEFAULT_EXPORT_CONFIG.nightlyExportEnabled).toBe(false)
  })

  test('kill-switch : scheduler bloqué quand actif', () => {
    const plan = planSchedulerCycle({ ...validSchedulerConfig, killSwitchActive: true }, 'c1', scheduledAt)
    expect(plan.status).toBe('disabled')
    expect(plan.reason).toContain('Kill-switch')
  })

  test('kill-switch : worker bloqué quand actif', () => {
    const plan = planWorkerJob({ ...validWorkerConfig, killSwitchActive: true }, validJob)
    expect(plan.state).toBe('cancelled')
    expect(plan.reason).toContain('Kill-switch')
  })

  test('executionAllowed === false sur toutes les sorties', () => {
    const plans = [
      planSchedulerCycle(DEFAULT_SCHEDULER_CONFIG, 'c1', scheduledAt),
      planSchedulerCycle(validSchedulerConfig, 'c2', scheduledAt),
      planWorkerJob(DEFAULT_WORKER_CONFIG, validJob),
      planWorkerJob(validWorkerConfig, validJob),
      planNotification(DEFAULT_NOTIFICATION_CONFIG, validIntent),
      planNotification({ notificationsEnabled: true }, validIntent),
      planExport(DEFAULT_EXPORT_CONFIG, { ...validExportRequest, mode: 'nightly' }),
      planExport({ nightlyExportEnabled: false, killSwitchActive: false }, validExportRequest),
    ]
    for (const plan of plans) {
      expect(plan.executionAllowed).toBe(false)
    }
  })
})

// --- 6. Absence de réseau / de démarrage automatique ---

describe('Absence d’appel réseau', () => {
  test('aucun appel réseau ni démarrage automatique dans les modules Sprint 11', async () => {
    const files = [
      'src/scheduler/types.ts',
      'src/scheduler/validation.ts',
      'src/scheduler/cycle-plan.ts',
      'src/worker/types.ts',
      'src/worker/validation.ts',
      'src/worker/job-plan.ts',
      'src/notifications/types.ts',
      'src/notifications/validation.ts',
      'src/notifications/notification-plan.ts',
      'src/exports/types.ts',
      'src/exports/validation.ts',
      'src/exports/export-plan.ts',
    ]
    const forbidden = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|setInterval|setTimeout)\s*\(/g
    const nodeImport = /from\s+['"]node:/

    for (const file of files) {
      const source = await Bun.file(file).text()
      expect(source).not.toMatch(forbidden)
      expect(source).not.toMatch(nodeImport)
    }
  })
})
