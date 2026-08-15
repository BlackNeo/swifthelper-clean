// Validation du scheduler (pure, déterministe).
// Toute valeur obligatoire pending ou invalide est signalée explicitement.

import type { SchedulerConfig } from './types'

export type SchedulerValidationIssue = {
  code: string
  message: string
  field: string
}

function issue(code: string, message: string, field: string): SchedulerValidationIssue {
  return { code, message, field }
}

export function validateSchedulerConfig(config: SchedulerConfig): SchedulerValidationIssue[] {
  const issues: SchedulerValidationIssue[] = []

  if (config.frequencyMs === null) {
    issues.push(
      issue('frequency-not-validated', 'Fréquence de cycle non validée (paramètre obligatoire pending).', 'frequencyMs'),
    )
  } else if (!Number.isFinite(config.frequencyMs) || config.frequencyMs <= 0) {
    issues.push(
      issue('invalid-frequency', 'Fréquence de cycle invalide (doit être un nombre fini strictement positif).', 'frequencyMs'),
    )
  }

  if (config.windowMs === null) {
    issues.push(
      issue('window-not-validated', 'Fenêtre de calcul non validée (paramètre obligatoire pending).', 'windowMs'),
    )
  } else if (!Number.isFinite(config.windowMs) || config.windowMs <= 0) {
    issues.push(
      issue('invalid-window', 'Fenêtre de calcul invalide (doit être un nombre fini strictement positif).', 'windowMs'),
    )
  }

  if (config.maxCyclesPerRun === null) {
    issues.push(
      issue('max-cycles-not-validated', 'Nombre maximal de cycles non validé (paramètre obligatoire pending).', 'maxCyclesPerRun'),
    )
  } else if (!Number.isInteger(config.maxCyclesPerRun) || config.maxCyclesPerRun < 1) {
    issues.push(
      issue('invalid-max-cycles', 'Nombre maximal de cycles invalide (doit être un entier >= 1).', 'maxCyclesPerRun'),
    )
  }

  return issues
}
