// Journal d'événements ML (Sprint 13, étape 5).
// Journal local, en mémoire, pur et déterministe : aucun stockage externe,
// aucune API, aucun worker, aucun appel réseau, aucune donnée sensible.
// Tous les horodatages sont contrôlés (fournis par l'appelant) : aucune
// horloge système, aucun aléa. Le même événement journalisé deux fois produit
// le même id et n'est pas dupliqué (idempotence).

import { mlModes, type MlMode } from './types'

export const mlEventKinds = [
  'observation',
  'prediction',
  'rejected-prediction',
  'low-confidence',
  'divergence',
  'paper-review',
  'promotion',
  'rejection',
  'rollback',
  'anomaly',
] as const
export type MlEventKind = (typeof mlEventKinds)[number]

export const ML_EVENT_KIND_LABELS: Record<MlEventKind, string> = {
  observation: 'Observation shadow',
  prediction: 'Prédiction',
  'rejected-prediction': 'Prédiction rejetée',
  'low-confidence': 'Confiance faible',
  divergence: 'Divergence ML / décision déterministe',
  'paper-review': 'Revue paper',
  promotion: 'Promotion manuelle',
  rejection: 'Rejet',
  rollback: 'Rollback logique',
  anomaly: 'Anomalie',
}

export type MlEventPayload = Readonly<Record<string, unknown>>

// Un événement ML ne contient que des données autorisées : aucun secret, clé
// API, email, donnée personnelle, identifiant brut, donnée future, look-ahead
// ou donnée live n'est représentable dans ce type.
export type MlEvent = {
  id: string
  kind: MlEventKind
  mode: MlMode
  symbol: string
  modelVersion: string
  featureVersion: string
  controlledTimestamp: string
  reasons: readonly string[]
  payload?: MlEventPayload
}

export type MlEventDraft = Omit<MlEvent, 'id'>

export type EventRejectionCode =
  | 'invalid-kind'
  | 'invalid-mode'
  | 'invalid-shape'
  | 'invalid-timestamp'
  | 'sensitive-data'

export type RecordEventResult =
  | { ok: true; event: MlEvent; duplicate: boolean }
  | { ok: false; code: EventRejectionCode; reason: string }

// --- Détection de données sensibles (locale, récursive, déterministe) ---

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/
const SECRET_PATTERN = /\b(sk|pk|rk|ak)[_-][A-Za-z0-9]{12,}\b/i
const BEARER_PATTERN = /\bbearer\s+[A-Za-z0-9._-]{8,}\b/i
const FORBIDDEN_KEY_PATTERN =
  /secret|password|credential|api[-_]?key|token|email|birth|phone|address|ssn|passport|raw[-_]?id|user[-_]?id|account[-_]?id|session|look[-_]?ahead|label|future|live/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Retourne la première donnée sensible trouvée, ou null si l'entrée est saine. */
export function containsSensitiveData(value: unknown): string | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = containsSensitiveData(item)
      if (nested !== null) return nested
    }
    return null
  }
  if (!isRecord(value)) {
    if (typeof value === 'string') {
      if (EMAIL_PATTERN.test(value)) return 'Email détecté'
      if (SECRET_PATTERN.test(value) || BEARER_PATTERN.test(value)) return 'Secret ou clé API détecté'
    }
    return null
  }
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEY_PATTERN.test(key)) return `Clé interdite : ${key}`
    const nested = containsSensitiveData(child)
    if (nested !== null) return nested
  }
  return null
}

// --- Id déterministe (aucun compteur global, aucun aléa) ---

export function createEventId(draft: MlEventDraft): string {
  const seed = [
    draft.kind,
    draft.mode,
    draft.symbol,
    draft.modelVersion,
    draft.featureVersion,
    draft.controlledTimestamp,
    ...draft.reasons,
  ].join('|')
  let hash = 5381
  for (let i = 0; i < seed.length; i += 1) {
    hash = Math.imul(hash, 33) ^ seed.charCodeAt(i)
  }
  return `evt-${(hash >>> 0).toString(16)}`
}

// --- Validation d'un brouillon d'événement ---

export function validateEventDraft(draft: unknown): RecordEventResult {
  if (!isRecord(draft)) {
    return { ok: false, code: 'invalid-shape', reason: 'Événement non structuré' }
  }
  if (typeof draft.kind !== 'string' || !(mlEventKinds as readonly string[]).includes(draft.kind)) {
    return { ok: false, code: 'invalid-kind', reason: `Kind d’événement inconnu : ${String(draft.kind)}` }
  }
  if (typeof draft.mode !== 'string' || !(mlModes as readonly string[]).includes(draft.mode)) {
    return { ok: false, code: 'invalid-mode', reason: `Mode ML inconnu : ${String(draft.mode)}` }
  }
  for (const key of ['symbol', 'modelVersion', 'featureVersion', 'controlledTimestamp']) {
    const value = draft[key]
    if (typeof value !== 'string' || value.trim() === '') {
      return { ok: false, code: 'invalid-shape', reason: `Champ manquant : ${key}` }
    }
  }
  if (Number.isNaN(Date.parse(draft.controlledTimestamp as string))) {
    return { ok: false, code: 'invalid-timestamp', reason: 'Timestamp contrôlé illisible' }
  }
  if (!Array.isArray(draft.reasons) || draft.reasons.some((r) => typeof r !== 'string')) {
    return { ok: false, code: 'invalid-shape', reason: 'reasons doit être une liste de chaînes' }
  }
  if (draft.payload !== undefined && (!isRecord(draft.payload) || Array.isArray(draft.payload))) {
    return { ok: false, code: 'invalid-shape', reason: 'payload doit être un objet' }
  }
  const sensitive = containsSensitiveData(draft)
  if (sensitive !== null) {
    return { ok: false, code: 'sensitive-data', reason: `Donnée sensible rejetée : ${sensitive}` }
  }
  const asDraft = draft as unknown as MlEventDraft
  const event: MlEvent = { ...asDraft, id: createEventId(asDraft) }
  return { ok: true, event, duplicate: false }
}

// --- Append pur (immutable) ---

export function appendEvent(
  journal: readonly MlEvent[],
  draft: MlEventDraft | unknown,
): { journal: readonly MlEvent[]; result: RecordEventResult } {
  const result = validateEventDraft(draft)
  if (!result.ok) return { journal, result }
  if (journal.some((e) => e.id === result.event.id)) {
    return { journal, result: { ok: true, event: result.event, duplicate: true } }
  }
  return { journal: [...journal, result.event], result }
}

// --- Journal en mémoire ---

export class MlEventLog {
  private readonly events: MlEvent[] = []

  record(draft: MlEventDraft): RecordEventResult {
    const result = validateEventDraft(draft)
    if (!result.ok) return result
    if (this.events.some((e) => e.id === result.event.id)) {
      return { ok: true, event: result.event, duplicate: true }
    }
    this.events.push(result.event)
    return result
  }

  size(): number {
    return this.events.length
  }

  entries(): readonly MlEvent[] {
    return [...this.events]
  }

  byKind(kind: MlEventKind): readonly MlEvent[] {
    return this.events.filter((e) => e.kind === kind)
  }

  count(kind: MlEventKind): number {
    return this.events.reduce((n, e) => (e.kind === kind ? n + 1 : n), 0)
  }

  latest(kind: MlEventKind): MlEvent | null {
    for (let i = this.events.length - 1; i >= 0; i -= 1) {
      if (this.events[i].kind === kind) return this.events[i]
    }
    return null
  }
}
