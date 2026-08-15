// Exports contrôlés — contrats purs (préparation Sprint 11).
// ML_EXPORT_NIGHTLY_ENABLED reste false : aucun export nocturne n'est déclenché.

export type ExportMode = 'manual' | 'nightly'

export type ExportConfig = {
  /** ML_EXPORT_NIGHTLY_ENABLED — false par défaut, jamais activé ici. */
  nightlyExportEnabled: boolean
  /** Kill-switch S09 : actif par défaut (bloque les exports nocturnes). */
  killSwitchActive: boolean
}

export const DEFAULT_EXPORT_CONFIG: ExportConfig = {
  nightlyExportEnabled: false,
  killSwitchActive: true,
}

export type ExportSchema = {
  name: string
  version: string
  columns: readonly string[]
}

export type ExportRow = Record<string, string | number | boolean>

export type ExportRequest = {
  mode: ExportMode
  schema: ExportSchema | null
  rows: readonly ExportRow[]
}

export type ExportPlanStatus = 'disabled' | 'rejected' | 'ready'

export type ExportPlan = {
  mode: ExportMode
  status: ExportPlanStatus
  reason: string
  executionAllowed: false
}
