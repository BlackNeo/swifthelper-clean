// Planification des exports (pure, déterministe).
// Aucun export automatique : nightly reste désactivé, tout reste paper-only.

import type { ExportConfig, ExportPlan, ExportRequest } from './types'
import { validateExportRows, validateExportSchema } from './validation'

export function planExport(config: ExportConfig, request: ExportRequest): ExportPlan {
  const base = { mode: request.mode, executionAllowed: false as const }

  if (request.mode === 'nightly' && !config.nightlyExportEnabled) {
    return {
      ...base,
      status: 'disabled',
      reason: 'Export nocturne désactivé (ML_EXPORT_NIGHTLY_ENABLED = false).',
    }
  }

  if (request.mode === 'nightly' && config.killSwitchActive) {
    return {
      ...base,
      status: 'disabled',
      reason: 'Kill-switch actif : aucun export nocturne.',
    }
  }

  if (request.schema === null) {
    return {
      ...base,
      status: 'rejected',
      reason: 'Schéma d’export absent (paramètre obligatoire pending).',
    }
  }

  const schemaIssues = validateExportSchema(request.schema)
  if (schemaIssues.length > 0) {
    return {
      ...base,
      status: 'rejected',
      reason: `Schéma invalide : ${schemaIssues.map((item) => item.code).join(', ')}.`,
    }
  }

  const rowIssues = validateExportRows(request.schema, request.rows)
  if (rowIssues.length > 0) {
    return {
      ...base,
      status: 'rejected',
      reason: `Lignes invalides ou sensibles : ${rowIssues.map((item) => item.code).join(', ')}.`,
    }
  }

  return {
    ...base,
    status: 'ready',
    reason: 'Export contrôlé et agrégé prêt (paper-only, aucune génération automatique).',
  }
}
