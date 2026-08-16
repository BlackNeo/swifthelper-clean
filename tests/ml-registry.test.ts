import { describe, expect, test } from 'bun:test'
import {
  MlEventLog,
  appendEvent,
  containsSensitiveData,
  createEventId,
  mlEventKinds,
  type MlEvent,
  type MlEventDraft,
} from '../src/ml/event-log'
import {
  allModels,
  createRegistry,
  getModel,
  isModelUsable,
  latestApprovedModel,
  modelStatuses,
  promoteModel,
  registerModel,
  rejectModel,
  rollbackModel,
  statusOf,
  type ModelRegistry,
} from '../src/ml/model-registry'

// --- Fixtures ---

const TS = '2026-08-16T09:00:00.000Z'
const TS_LATER = '2026-08-16T10:00:00.000Z'
const MODEL = 'model-v1-shadow-a'
const FEATURES = 'features-v0.1'

function eventDraft(overrides: Partial<MlEventDraft> = {}): MlEventDraft {
  return {
    kind: 'observation',
    mode: 'shadow',
    symbol: 'BTC/USDT',
    modelVersion: MODEL,
    featureVersion: FEATURES,
    controlledTimestamp: TS,
    reasons: ['Observation shadow enregistrée.'],
    ...overrides,
  }
}

// --- Journal d'événements ---

describe('Journal d’événements — kinds autorisés', () => {
  test('les 10 kinds autorisés sont journalisables', () => {
    expect(mlEventKinds).toEqual([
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
    ])
    const log = new MlEventLog()
    for (const kind of mlEventKinds) {
      const result = log.record(eventDraft({ kind }))
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.event.kind).toBe(kind)
    }
    expect(log.size()).toBe(10)
    for (const kind of mlEventKinds) expect(log.count(kind)).toBe(1)
  })

  test('kind inconnu rejeté', () => {
    const log = new MlEventLog()
    const result = log.record({ ...eventDraft(), kind: 'trade' } as unknown as MlEventDraft)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('invalid-kind')
      expect(result.reason).toContain('inconnu')
    }
    expect(log.size()).toBe(0)
  })

  test('mode live interdit → rejeté', () => {
    const result = new MlEventLog().record({ ...eventDraft(), mode: 'live' } as unknown as MlEventDraft)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('invalid-mode')
  })

  test('timestamp contrôlé illisible → rejeté', () => {
    const result = new MlEventLog().record(eventDraft({ controlledTimestamp: 'hier' }))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('invalid-timestamp')
  })
})

describe('Journal d’événements — aucune donnée sensible', () => {
  test('secret dans reasons rejeté', () => {
    const result = new MlEventLog().record(
      eventDraft({ reasons: ['clé chargée : sk-1234567890abcdef'] }),
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('sensitive-data')
      expect(result.reason).toContain('Secret')
    }
  })

  test('email dans payload rejeté', () => {
    const result = new MlEventLog().record(eventDraft({ payload: { contact: 'user@example.com' } }))
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('sensitive-data')
      expect(result.reason).toContain('Email')
    }
  })

  test('clé API en nom de champ rejetée', () => {
    const result = new MlEventLog().record(eventDraft({ payload: { apiKey: 'abc' } }))
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('sensitive-data')
      expect(result.reason).toContain('Clé interdite')
    }
  })

  test('donnée live rejetée', () => {
    const result = new MlEventLog().record(eventDraft({ payload: { live: true } }))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('sensitive-data')
  })

  test('look-ahead / label rejeté', () => {
    const result = new MlEventLog().record(eventDraft({ payload: { label: 'future-gain' } }))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('sensitive-data')
  })

  test('containsSensitiveData détecte un email imbriqué', () => {
    expect(containsSensitiveData({ nested: { list: ['a@b.co'] } })).not.toBeNull()
    expect(containsSensitiveData({ reasons: ['observation'], payload: { probability: 0.7 } })).toBeNull()
  })

  test('un événement journalisé ne porte aucun champ sensible', () => {
    const result = new MlEventLog().record(eventDraft({ payload: { prediction: 'long', probability: 0.7 } }))
    expect(result.ok).toBe(true)
    if (result.ok) {
      const serialized = JSON.stringify(result.event)
      expect(serialized).not.toMatch(/api[-_]?key|secret|email|password|token/i)
      expect(serialized).not.toMatch(/live|label|look[-_]?ahead/i)
    }
  })
})

describe('Journal d’événements — déterminisme et idempotence', () => {
  test('mêmes entrées → même id', () => {
    expect(createEventId(eventDraft())).toBe(createEventId(eventDraft()))
    expect(createEventId(eventDraft({ kind: 'prediction' }))).not.toBe(createEventId(eventDraft()))
  })

  test('append idempotent : le doublon est signalé et non ajouté', () => {
    const first = appendEvent([], eventDraft())
    expect(first.result.ok).toBe(true)
    if (!first.result.ok) throw new Error(first.result.reason)
    expect(first.result.duplicate).toBe(false)
    expect(first.journal).toHaveLength(1)

    const second = appendEvent(first.journal, eventDraft())
    expect(second.result.ok).toBe(true)
    if (!second.result.ok) throw new Error(second.result.reason)
    expect(second.result.duplicate).toBe(true)
    expect(second.journal).toHaveLength(1)
  })

  test('le journal en classe est idempotent et ordonné', () => {
    const log = new MlEventLog()
    const a = log.record(eventDraft())
    const b = log.record(eventDraft())
    expect(a.ok && b.ok).toBe(true)
    if (!a.ok || !b.ok) throw new Error('échec d’enregistrement')
    expect(b.duplicate).toBe(true)
    expect(log.size()).toBe(1)
    expect(log.entries()).toEqual([a.event])
  })

  test('byKind, count et latest reflètent l’ordre d’append', () => {
    const log = new MlEventLog()
    log.record(eventDraft({ kind: 'observation', reasons: ['obs 1'] }))
    log.record(eventDraft({ kind: 'prediction', reasons: ['prédiction'] }))
    log.record(eventDraft({ kind: 'observation', reasons: ['obs 2'] }))
    expect(log.count('observation')).toBe(2)
    expect(log.count('prediction')).toBe(1)
    expect(log.byKind('observation').map((e) => e.reasons[0])).toEqual(['obs 1', 'obs 2'])
    expect(log.latest('observation')?.reasons[0]).toBe('obs 2')
    expect(log.latest('anomaly')).toBeNull()
  })
})

// --- Registre de modèles ---

function baseRegistry(): ModelRegistry {
  const created = registerModel(createRegistry(), {
    version: MODEL,
    featureVersion: FEATURES,
    controlledTimestamp: TS,
    reason: 'Enregistrement manuel du modèle.',
  })
  if (!created.ok) throw new Error(created.reason)
  return created.registry
}

function promote(registry: ModelRegistry, version: string, to: ModelRegistryStatus, at = TS_LATER) {
  const result = promoteModel(registry, version, {
    to,
    controlledTimestamp: at,
    reason: `Promotion manuelle vers ${to}.`,
  })
  if (!result.ok) throw new Error(result.reason)
  return result.registry
}

type ModelRegistryStatus = (typeof modelStatuses)[number]

describe('Registre de modèles — enregistrement', () => {
  test('les statuts exacts : draft, shadow, approved-for-paper, rejected, rolled-back', () => {
    expect(modelStatuses).toEqual(['draft', 'shadow', 'approved-for-paper', 'rejected', 'rolled-back'])
  })

  test('un enregistrement crée un modèle draft avec transition initiale', () => {
    const registry = baseRegistry()
    const record = getModel(registry, MODEL)
    expect(record?.status).toBe('draft')
    expect(record?.featureVersion).toBe(FEATURES)
    expect(record?.transitions).toHaveLength(1)
    expect(record?.transitions[0]).toEqual({
      from: null,
      to: 'draft',
      controlledTimestamp: TS,
      reason: 'Enregistrement manuel du modèle.',
    })
    expect(record?.createdAt).toBe(TS)
  })

  test('version dupliquée rejetée', () => {
    const result = registerModel(baseRegistry(), {
      version: MODEL,
      featureVersion: FEATURES,
      controlledTimestamp: TS,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('duplicate-version')
  })

  test('raison sensible rejetée à l’enregistrement', () => {
    const result = registerModel(createRegistry(), {
      version: 'model-x',
      featureVersion: FEATURES,
      controlledTimestamp: TS,
      reason: 'via user@example.com',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('sensitive-data')
  })
})

describe('Registre de modèles — promotion manuelle uniquement', () => {
  test('escalier strict draft → shadow → approved-for-paper', () => {
    let registry = baseRegistry()
    expect(statusOf(registry, MODEL)).toBe('draft')
    registry = promote(registry, MODEL, 'shadow')
    expect(statusOf(registry, MODEL)).toBe('shadow')
    registry = promote(registry, MODEL, 'approved-for-paper')
    expect(statusOf(registry, MODEL)).toBe('approved-for-paper')
    expect(getModel(registry, MODEL)?.transitions).toHaveLength(3)
  })

  test('aucune promotion automatique : un enregistrement reste draft', () => {
    const registry = baseRegistry()
    expect(statusOf(registry, MODEL)).toBe('draft')
    expect(allModels(registry).every((m) => m.status === 'draft')).toBe(true)
  })

  test('promotion directe draft → approved-for-paper interdite', () => {
    const result = promoteModel(baseRegistry(), MODEL, {
      to: 'approved-for-paper',
      controlledTimestamp: TS,
      reason: 'court-circuit',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('invalid-transition')
      expect(result.reason).toContain('draft')
    }
  })

  test('rétrogradation interdite', () => {
    const registry = promote(promote(baseRegistry(), MODEL, 'shadow'), MODEL, 'approved-for-paper')
    const result = promoteModel(registry, MODEL, {
      to: 'shadow',
      controlledTimestamp: TS_LATER,
      reason: 'retour en arrière',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('invalid-transition')
  })

  test('version inconnue → unknown-version', () => {
    const result = promoteModel(createRegistry(), 'inexistant', {
      to: 'shadow',
      controlledTimestamp: TS,
      reason: 'test',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('unknown-version')
  })

  test('raison manquante → invalid-input', () => {
    const result = promoteModel(baseRegistry(), MODEL, {
      to: 'shadow',
      controlledTimestamp: TS,
      reason: '   ',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('invalid-input')
  })
})

describe('Registre de modèles — rejet et rollback logique', () => {
  test('rejet manuel → rejected, statut terminal', () => {
    const rejected = rejectModel(baseRegistry(), MODEL, {
      controlledTimestamp: TS,
      reason: 'Rejet manuel après revue.',
    })
    expect(rejected.ok).toBe(true)
    if (!rejected.ok) throw new Error(rejected.reason)
    expect(statusOf(rejected.registry, MODEL)).toBe('rejected')

    const promoteAfter = promoteModel(rejected.registry, MODEL, {
      to: 'shadow',
      controlledTimestamp: TS_LATER,
      reason: 'tentative',
    })
    expect(promoteAfter.ok).toBe(false)
    if (!promoteAfter.ok) expect(promoteAfter.code).toBe('invalid-transition')

    const rejectAgain = rejectModel(rejected.registry, MODEL, {
      controlledTimestamp: TS_LATER,
      reason: 'nouveau rejet',
    })
    expect(rejectAgain.ok).toBe(false)
    if (!rejectAgain.ok) expect(rejectAgain.code).toBe('invalid-transition')
  })

  test('rollback logique : approved-for-paper → rolled-back', () => {
    const registry = promote(promote(baseRegistry(), MODEL, 'shadow'), MODEL, 'approved-for-paper')
    const rolled = rollbackModel(registry, MODEL, {
      controlledTimestamp: TS_LATER,
      reason: 'Rollback logique : version problématique.',
    })
    expect(rolled.ok).toBe(true)
    if (!rolled.ok) throw new Error(rolled.reason)
    expect(statusOf(rolled.registry, MODEL)).toBe('rolled-back')
    expect(getModel(rolled.registry, MODEL)?.transitions).toHaveLength(4)
  })

  test('rollback interdit depuis draft, shadow ou rejected', () => {
    for (const registry of [baseRegistry(), promote(baseRegistry(), MODEL, 'shadow')]) {
      const result = rollbackModel(registry, MODEL, {
        controlledTimestamp: TS_LATER,
        reason: 'rollback',
      })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.code).toBe('invalid-transition')
    }
    const rejected = rejectModel(baseRegistry(), MODEL, { controlledTimestamp: TS, reason: 'rejet' })
    if (!rejected.ok) throw new Error(rejected.reason)
    const rolled = rollbackModel(rejected.registry, MODEL, {
      controlledTimestamp: TS_LATER,
      reason: 'rollback',
    })
    expect(rolled.ok).toBe(false)
    if (!rolled.ok) expect(rolled.code).toBe('invalid-transition')
  })

  test('rolled-back → draft (redépot manuel) puis re-promotion possible', () => {
    const approved = promote(promote(baseRegistry(), MODEL, 'shadow'), MODEL, 'approved-for-paper')
    const rolled = rollbackModel(approved, MODEL, {
      controlledTimestamp: TS_LATER,
      reason: 'Rollback logique.',
    })
    if (!rolled.ok) throw new Error(rolled.reason)
    const redrafted = promoteModel(rolled.registry, MODEL, {
      to: 'draft',
      controlledTimestamp: TS_LATER,
      reason: 'Redépot manuel après rollback.',
    })
    expect(redrafted.ok).toBe(true)
    if (!redrafted.ok) throw new Error(redrafted.reason)
    expect(statusOf(redrafted.registry, MODEL)).toBe('draft')

    const reShadow = promoteModel(redrafted.registry, MODEL, {
      to: 'shadow',
      controlledTimestamp: TS_LATER,
      reason: 'Re-promotion.',
    })
    expect(reShadow.ok).toBe(true)
    if (!reShadow.ok) throw new Error(reShadow.reason)
    expect(statusOf(reShadow.registry, MODEL)).toBe('shadow')
  })

  test('raison sensible rejetée lors d’une mutation', () => {
    const result = promoteModel(baseRegistry(), MODEL, {
      to: 'shadow',
      controlledTimestamp: TS,
      reason: 'clef sk-1234567890abcdef',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('sensitive-data')
  })
})

describe('Registre de modèles — utilisabilité', () => {
  test('modèle pending (draft), rejected, rolled-back ou inconnu inutilisable', () => {
    const draft = baseRegistry()
    expect(isModelUsable(draft, MODEL)).toBe(false)
    expect(isModelUsable(draft, MODEL, 'shadow')).toBe(false)

    const rejected = rejectModel(draft, MODEL, { controlledTimestamp: TS, reason: 'rejet' })
    if (!rejected.ok) throw new Error(rejected.reason)
    expect(isModelUsable(rejected.registry, MODEL)).toBe(false)
    expect(isModelUsable(rejected.registry, MODEL, 'shadow')).toBe(false)

    const approved = promote(promote(baseRegistry(), MODEL, 'shadow'), MODEL, 'approved-for-paper')
    const rolled = rollbackModel(approved, MODEL, { controlledTimestamp: TS_LATER, reason: 'rollback' })
    if (!rolled.ok) throw new Error(rolled.reason)
    expect(isModelUsable(rolled.registry, MODEL)).toBe(false)
    expect(isModelUsable(rolled.registry, MODEL, 'shadow')).toBe(false)

    expect(isModelUsable(createRegistry(), MODEL)).toBe(false)
  })

  test('modèle shadow : observation uniquement, jamais pour le paper', () => {
    const registry = promote(baseRegistry(), MODEL, 'shadow')
    expect(isModelUsable(registry, MODEL, 'shadow')).toBe(true)
    expect(isModelUsable(registry, MODEL, 'paper')).toBe(false)
    expect(isModelUsable(registry, MODEL)).toBe(false)
  })

  test('modèle approved-for-paper : utilisable pour les deux finalités', () => {
    const registry = promote(promote(baseRegistry(), MODEL, 'shadow'), MODEL, 'approved-for-paper')
    expect(isModelUsable(registry, MODEL, 'shadow')).toBe(true)
    expect(isModelUsable(registry, MODEL, 'paper')).toBe(true)
    expect(isModelUsable(registry, MODEL)).toBe(true)
  })

  test('latestApprovedModel retourne la promotion la plus récente', () => {
    let registry = baseRegistry()
    const first = registerModel(registry, {
      version: 'model-v2-shadow-b',
      featureVersion: FEATURES,
      controlledTimestamp: TS,
      reason: 'Enregistrement.',
    })
    if (!first.ok) throw new Error(first.reason)
    registry = first.registry
    registry = promote(registry, MODEL, 'shadow', TS)
    registry = promote(registry, 'model-v2-shadow-b', 'shadow', TS)
    registry = promote(registry, MODEL, 'approved-for-paper', TS)
    registry = promote(registry, 'model-v2-shadow-b', 'approved-for-paper', TS_LATER)
    expect(latestApprovedModel(registry)?.version).toBe('model-v2-shadow-b')
    expect(latestApprovedModel(baseRegistry())).toBeNull()
  })
})

describe('Registre de modèles — déterminisme', () => {
  test('mêmes opérations → mêmes registres', () => {
    function build(): ModelRegistry {
      let r = baseRegistry()
      r = promote(r, MODEL, 'shadow', TS)
      r = promote(r, MODEL, 'approved-for-paper', TS_LATER)
      const rolled = rollbackModel(r, MODEL, { controlledTimestamp: TS_LATER, reason: 'rollback' })
      if (!rolled.ok) throw new Error(rolled.reason)
      return rolled.registry
    }
    expect(build()).toEqual(build())
  })

  test('la liste des statuts est stable', () => {
    expect(modelStatuses).toHaveLength(5)
  })
})

// --- Invariants du module ---

describe('Invariants du module', () => {
  test('absence d’API, de stockage externe, de worker et d’aléa', async () => {
    const files = ['src/ml/event-log.ts', 'src/ml/model-registry.ts']
    const forbiddenNetwork =
      /\b(fetch|XMLHttpRequest|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|setInterval|setTimeout)\s*\(/g
    const forbiddenRandomness = /\b(Math\.random|Date\.now|new\s+Date)\s*\(/g
    const nodeImport = /from\s+['"]node:/
    for (const file of files) {
      const source = await Bun.file(file).text()
      expect(source).not.toMatch(forbiddenNetwork)
      expect(source).not.toMatch(forbiddenRandomness)
      expect(source).not.toMatch(nodeImport)
    }
  })

  test('un événement typé ne peut pas porter de champ sensible', () => {
    const event: MlEvent = {
      id: 'evt-1',
      kind: 'observation',
      mode: 'shadow',
      symbol: 'BTC/USDT',
      modelVersion: MODEL,
      featureVersion: FEATURES,
      controlledTimestamp: TS,
      reasons: [],
    }
    expect(event).not.toHaveProperty('apiKey')
    expect(event).not.toHaveProperty('email')
    expect(event).not.toHaveProperty('secret')
  })
})
