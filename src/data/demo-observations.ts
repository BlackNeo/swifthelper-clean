import type {
  FeatureSet,
  ObservationRecord,
} from '../domain/observations'

const baseFeatureSet: FeatureSet = {
  id: 'market-observation',
  version: '1.0.0',
  definitions: {
    intensity: { kind: 'numeric', description: 'Synthetic normalized intensity.' },
    regime: { kind: 'categorical', description: 'Controlled synthetic category.' },
  },
}

const alternateFeatureSet: FeatureSet = {
  id: 'market-observation',
  version: '2.0.0',
  definitions: {
    intensity: { kind: 'numeric', description: 'Synthetic normalized intensity.' },
    state: { kind: 'categorical', description: 'Controlled synthetic state.' },
  },
}

const fixtureProvenance = {
  reference: 'sprint-05-fixture-set-a',
  transformation: 'fixture-normalization-v1',
  transformedAt: '2026-08-11T10:00:00.000Z',
  executionMode: 'fixture' as const,
}

const syntheticProvenance = {
  reference: 'sprint-05-synthetic-set-a',
  transformation: 'synthetic-normalization-v1',
  transformedAt: '2026-08-11T10:01:00.000Z',
  executionMode: 'synthetic' as const,
}

const manualProvenance = {
  reference: 'sprint-05-manual-check-a',
  transformation: 'manual-validation-v1',
  transformedAt: '2026-08-11T10:02:00.000Z',
  executionMode: 'manual' as const,
}

function observation(
  values: ObservationRecord['values'],
  overrides: Partial<ObservationRecord> = {},
): ObservationRecord {
  return {
    id: 'observation-valid-001',
    sessionId: 'session-observe-synthetic',
    source: 'synthetic',
    observedAt: '2026-08-11T09:00:00.000Z',
    featureSet: baseFeatureSet,
    values,
    metadata: { fixture: 'sprint-05', sensitivity: 'none' },
    quality: 'incomplete',
    provenance: syntheticProvenance,
    ...overrides,
  }
}

export const demoObservationRecords: ObservationRecord[] = [
  observation({ intensity: 0.42, regime: 'stable' }),
  observation(
    { intensity: null, regime: 'stable' },
    {
      id: 'observation-incomplete-001',
      source: 'fixture',
      provenance: fixtureProvenance,
    },
  ),
  observation(
    { intensity: 0.18, regime: 'quiet' },
    { id: '', provenance: fixtureProvenance },
  ),
  observation(
    { intensity: 0.24, regime: 'quiet' },
    { id: 'observation-no-session-001', sessionId: '', provenance: fixtureProvenance },
  ),
  observation(
    { intensity: 0.31, regime: 'unstable' },
    { id: 'observation-no-date-001', observedAt: '', provenance: fixtureProvenance },
  ),
  observation(
    { intensity: Number.NaN, regime: 'invalid-number' },
    { id: 'observation-nan-001', provenance: fixtureProvenance },
  ),
  observation(
    { intensity: Number.POSITIVE_INFINITY, regime: 'infinite-number' },
    { id: 'observation-infinite-001', provenance: fixtureProvenance },
  ),
  observation(
    { intensity: 0.51, regime: 'future' },
    {
      id: 'observation-future-001',
      observedAt: '2026-08-13T09:00:00.000Z',
      provenance: fixtureProvenance,
    },
  ),
  observation(
    { intensity: 0.63, regime: 'forbidden-source' },
    { id: 'observation-forbidden-source-001', source: 'exchange-real', provenance: fixtureProvenance },
  ),
  observation(
    { intensity: 0.72, regime: 'duplicate' },
    { id: 'observation-valid-001', provenance: manualProvenance },
  ),
  observation(
    { intensity: 0.37, state: 'controlled' },
    {
      id: 'observation-feature-set-v2-001',
      featureSet: alternateFeatureSet,
      provenance: manualProvenance,
      source: 'manual-test',
    },
  ),
]
