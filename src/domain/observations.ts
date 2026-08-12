export const observationSources = ['synthetic', 'fixture', 'manual-test'] as const
export type ObservationSource = (typeof observationSources)[number]

export const observationQualities = ['valid', 'incomplete', 'invalid'] as const
export type ObservationQuality = (typeof observationQualities)[number]

export type FeatureKind = 'numeric' | 'categorical'
export type FeatureValue = number | string | boolean | null

export type FeatureDefinition = {
  kind: FeatureKind
  description: string
}

export type FeatureSet = {
  id: string
  version: string
  definitions: Record<string, FeatureDefinition>
}

export type ObservationProvenance = {
  reference: string
  transformation: string
  transformedAt: string
  executionMode: 'synthetic' | 'fixture' | 'manual'
}

export type ObservationRecord = {
  id: string
  sessionId: string
  source: string
  observedAt: string
  featureSet: FeatureSet
  values: Record<string, FeatureValue>
  metadata: Record<string, string>
  quality: ObservationQuality
  provenance: ObservationProvenance
}

export type ObservationIssueCode =
  | 'missing_id'
  | 'missing_session'
  | 'missing_timestamp'
  | 'invalid_timestamp'
  | 'timestamp_incoherent'
  | 'missing_source'
  | 'forbidden_source'
  | 'missing_feature_set'
  | 'unversioned_feature_set'
  | 'missing_value'
  | 'invalid_value_type'
  | 'nan_value'
  | 'infinite_value'
  | 'duplicate_id'
  | 'missing_provenance'
  | 'invalid_provenance'
  | 'sensitive_metadata'

export type ObservationIssue = {
  code: ObservationIssueCode
  message: string
  field?: string
}

export type ObservationQualityReport = {
  quality: ObservationQuality
  issues: ObservationIssue[]
}

export type ObservationValidationOptions = {
  seenIds?: ReadonlySet<string>
  referenceTime?: string
}

const allowedSources = new Set<string>(observationSources)
const sensitiveMetadataPattern = /(secret|token|key|password|credential|api)/i

function issue(
  code: ObservationIssueCode,
  message: string,
  field?: string,
): ObservationIssue {
  return { code, message, field }
}

function isValidDate(value: string) {
  return Boolean(value.trim()) && !Number.isNaN(Date.parse(value))
}

export function validateObservation(
  record: ObservationRecord,
  options: ObservationValidationOptions = {},
): ObservationQualityReport {
  const invalidIssues: ObservationIssue[] = []
  const incompleteIssues: ObservationIssue[] = []
  const referenceTime = options.referenceTime ?? '2026-08-12T00:00:00.000Z'

  if (!record.id.trim()) {
    invalidIssues.push(issue('missing_id', 'Observation id is required.', 'id'))
  }

  if (!record.sessionId.trim()) {
    invalidIssues.push(issue('missing_session', 'Observation sessionId is required.', 'sessionId'))
  }

  if (!record.observedAt.trim()) {
    invalidIssues.push(issue('missing_timestamp', 'Observation timestamp is required.', 'observedAt'))
  } else if (!isValidDate(record.observedAt)) {
    invalidIssues.push(issue('invalid_timestamp', 'Observation timestamp is invalid.', 'observedAt'))
  } else if (isValidDate(referenceTime) && Date.parse(record.observedAt) > Date.parse(referenceTime)) {
    invalidIssues.push(issue('timestamp_incoherent', 'Observation timestamp is after the validation reference time.', 'observedAt'))
  }

  if (!record.source.trim()) {
    invalidIssues.push(issue('missing_source', 'Observation source is required.', 'source'))
  } else if (!allowedSources.has(record.source)) {
    invalidIssues.push(issue('forbidden_source', 'Observation source is not allowed in observe-only mode.', 'source'))
  }

  if (!record.featureSet.id.trim()) {
    invalidIssues.push(issue('missing_feature_set', 'Feature set id is required.', 'featureSet.id'))
  }

  if (!record.featureSet.version.trim()) {
    invalidIssues.push(issue('unversioned_feature_set', 'Feature set version is required.', 'featureSet.version'))
  }

  for (const [name, definition] of Object.entries(record.featureSet.definitions)) {
    const value = record.values[name]
    if (value === undefined || value === null) {
      incompleteIssues.push(issue('missing_value', `Feature value "${name}" is missing.`, `values.${name}`))
      continue
    }

    if (definition.kind === 'numeric') {
      if (typeof value !== 'number') {
        invalidIssues.push(issue('invalid_value_type', `Feature value "${name}" must be numeric.`, `values.${name}`))
      } else if (Number.isNaN(value)) {
        invalidIssues.push(issue('nan_value', `Feature value "${name}" is NaN.`, `values.${name}`))
      } else if (!Number.isFinite(value)) {
        invalidIssues.push(issue('infinite_value', `Feature value "${name}" is infinite.`, `values.${name}`))
      }
    } else if (typeof value !== 'string' && typeof value !== 'boolean') {
      invalidIssues.push(issue('invalid_value_type', `Feature value "${name}" must be categorical.`, `values.${name}`))
    }
  }

  for (const key of Object.keys(record.metadata)) {
    if (sensitiveMetadataPattern.test(key)) {
      invalidIssues.push(issue('sensitive_metadata', `Metadata key "${key}" is not allowed.`, `metadata.${key}`))
    }
  }

  if (!record.provenance.reference.trim() || !record.provenance.transformation.trim()) {
    invalidIssues.push(issue('missing_provenance', 'Provenance reference and transformation are required.', 'provenance'))
  }

  if (!isValidDate(record.provenance.transformedAt)) {
    invalidIssues.push(issue('invalid_provenance', 'Provenance transformation timestamp is invalid.', 'provenance.transformedAt'))
  }

  if (options.seenIds?.has(record.id) && record.id.trim()) {
    invalidIssues.push(issue('duplicate_id', 'Observation id is duplicated.', 'id'))
  }

  return {
    quality: invalidIssues.length > 0 ? 'invalid' : incompleteIssues.length > 0 ? 'incomplete' : 'valid',
    issues: [...invalidIssues, ...incompleteIssues],
  }
}
