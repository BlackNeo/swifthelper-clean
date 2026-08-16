// Registre local de versions de modèles ML (Sprint 13, étape 5).
// Registre en mémoire, pur et déterministe : aucun stockage externe, aucune
// API, aucun worker, aucun appel réseau. La promotion est manuelle uniquement
// (escalier strict draft → shadow → approved-for-paper) ; le rollback est
// logique (aucun fichier ni artefact supprimé) ; un modèle draft (pending),
// rejected ou rolled-back est inutilisable.

import { containsSensitiveData } from './event-log'

export const modelStatuses = [
  'draft',
  'shadow',
  'approved-for-paper',
  'rejected',
  'rolled-back',
] as const
export type ModelStatus = (typeof modelStatuses)[number]

export const MODEL_STATUS_LABELS: Record<ModelStatus, string> = {
  draft: 'Brouillon (pending) — inutilisable',
  shadow: 'Shadow — observation uniquement',
  'approved-for-paper': 'Approuvé paper — utilisable en paper',
  rejected: 'Rejeté — inutilisable',
  'rolled-back': 'Rollback logique — inutilisable',
}

export type ModelPurpose = 'shadow' | 'paper'

// Promotions manuelles autorisées (escalier strict). Un modèle rejected est
// terminal ; un modèle rolled-back ne peut être que redéposé en draft.
const PROMOTION_TABLE: Record<ModelStatus, readonly ModelStatus[]> = {
  draft: ['shadow'],
  shadow: ['approved-for-paper'],
  'approved-for-paper': [],
  rejected: [],
  'rolled-back': ['draft'],
}

export type ModelTransition = {
  from: ModelStatus | null
  to: ModelStatus
  controlledTimestamp: string
  reason: string
}

export type ModelRecord = {
  version: string
  status: ModelStatus
  featureVersion: string
  createdAt: string
  updatedAt: string
  transitions: readonly ModelTransition[]
}

export type ModelRegistry = {
  models: Readonly<Record<string, ModelRecord>>
}

export type RegisterResult =
  | { ok: true; registry: ModelRegistry; record: ModelRecord }
  | {
      ok: false
      code: 'duplicate-version' | 'invalid-input' | 'sensitive-data'
      reason: string
    }

export type MutationResult =
  | { ok: true; registry: ModelRegistry; record: ModelRecord; transition: ModelTransition }
  | {
      ok: false
      code: 'unknown-version' | 'invalid-transition' | 'invalid-input' | 'sensitive-data'
      reason: string
    }

export type RegistryInput = {
  controlledTimestamp: string
  reason: string
}

function isControlledTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && !Number.isNaN(Date.parse(value))
}

export function createRegistry(): ModelRegistry {
  return { models: {} }
}

export function registerModel(
  registry: ModelRegistry,
  input: { version: string; featureVersion: string; controlledTimestamp: string; reason?: string },
): RegisterResult {
  const { version, featureVersion, controlledTimestamp } = input
  const reason = input.reason ?? ''
  if (typeof version !== 'string' || version.trim() === '') {
    return { ok: false, code: 'invalid-input', reason: 'Version manquante' }
  }
  if (typeof featureVersion !== 'string' || featureVersion.trim() === '') {
    return { ok: false, code: 'invalid-input', reason: 'featureVersion manquante' }
  }
  if (!isControlledTimestamp(controlledTimestamp)) {
    return { ok: false, code: 'invalid-input', reason: 'Timestamp contrôlé illisible' }
  }
  if (registry.models[version] !== undefined) {
    return { ok: false, code: 'duplicate-version', reason: `Version déjà enregistrée : ${version}` }
  }
  const sensitive = containsSensitiveData({ version, reason })
  if (sensitive !== null) {
    return { ok: false, code: 'sensitive-data', reason: `Donnée sensible rejetée : ${sensitive}` }
  }
  const record: ModelRecord = {
    version,
    status: 'draft',
    featureVersion,
    createdAt: controlledTimestamp,
    updatedAt: controlledTimestamp,
    transitions: [{ from: null, to: 'draft', controlledTimestamp, reason }],
  }
  return { ok: true, registry: { models: { ...registry.models, [version]: record } }, record }
}

function transition(
  registry: ModelRegistry,
  version: string,
  to: ModelStatus,
  input: RegistryInput,
  allow: (from: ModelStatus) => boolean,
  failReason: (from: ModelStatus) => string,
): MutationResult {
  const record = registry.models[version]
  if (record === undefined) {
    return { ok: false, code: 'unknown-version', reason: `Version inconnue : ${version}` }
  }
  if (!isControlledTimestamp(input.controlledTimestamp)) {
    return { ok: false, code: 'invalid-input', reason: 'Timestamp contrôlé illisible' }
  }
  if (typeof input.reason !== 'string' || input.reason.trim() === '') {
    return { ok: false, code: 'invalid-input', reason: 'Raison requise' }
  }
  if (!allow(record.status)) {
    return { ok: false, code: 'invalid-transition', reason: failReason(record.status) }
  }
  const sensitive = containsSensitiveData({ reason: input.reason })
  if (sensitive !== null) {
    return { ok: false, code: 'sensitive-data', reason: `Donnée sensible rejetée : ${sensitive}` }
  }
  const entry: ModelTransition = {
    from: record.status,
    to,
    controlledTimestamp: input.controlledTimestamp,
    reason: input.reason,
  }
  const updated: ModelRecord = {
    ...record,
    status: to,
    updatedAt: input.controlledTimestamp,
    transitions: [...record.transitions, entry],
  }
  return {
    ok: true,
    registry: { models: { ...registry.models, [version]: updated } },
    record: updated,
    transition: entry,
  }
}

/** Promotion manuelle uniquement : escalier draft → shadow → approved-for-paper. */
export function promoteModel(
  registry: ModelRegistry,
  version: string,
  input: { to: ModelStatus; controlledTimestamp: string; reason: string },
): MutationResult {
  return transition(
    registry,
    version,
    input.to,
    input,
    (from) => PROMOTION_TABLE[from].includes(input.to),
    (from) => `Transition ${from} → ${input.to} interdite (promotion manuelle en escalier uniquement)`,
  )
}

/** Rejet manuel. Le statut rejected est terminal. */
export function rejectModel(registry: ModelRegistry, version: string, input: RegistryInput): MutationResult {
  return transition(
    registry,
    version,
    'rejected',
    input,
    (from) => from !== 'rejected',
    (from) => `Modèle déjà rejeté (statut terminal) : ${from}`,
  )
}

/** Rollback logique : uniquement depuis approved-for-paper. Aucun artefact supprimé. */
export function rollbackModel(registry: ModelRegistry, version: string, input: RegistryInput): MutationResult {
  return transition(
    registry,
    version,
    'rolled-back',
    input,
    (from) => from === 'approved-for-paper',
    (from) => `Rollback logique autorisé uniquement depuis approved-for-paper (statut actuel : ${from})`,
  )
}

export function getModel(registry: ModelRegistry, version: string): ModelRecord | null {
  return registry.models[version] ?? null
}

export function statusOf(registry: ModelRegistry, version: string): ModelStatus | null {
  return getModel(registry, version)?.status ?? null
}

/**
 * Un modèle est utilisable uniquement s'il est approuvé paper (pour toute
 * finalité) ou shadow (pour la finalité « shadow » uniquement). Un modèle
 * draft (pending), rejected, rolled-back ou inconnu est inutilisable.
 */
export function isModelUsable(
  registry: ModelRegistry,
  version: string,
  purpose: ModelPurpose = 'paper',
): boolean {
  const record = registry.models[version]
  if (record === undefined) return false
  if (record.status === 'approved-for-paper') return true
  if (record.status === 'shadow') return purpose === 'shadow'
  return false
}

export function allModels(registry: ModelRegistry): readonly ModelRecord[] {
  return Object.values(registry.models)
}

/** Modèle approved-for-paper le plus récemment promu (par timestamp contrôlé). */
export function latestApprovedModel(registry: ModelRegistry): ModelRecord | null {
  const approved = allModels(registry).filter((m) => m.status === 'approved-for-paper')
  if (approved.length === 0) return null
  return [...approved].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0))[0]
}
