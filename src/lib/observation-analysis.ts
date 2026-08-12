import {
  validateObservation,
  type ObservationQualityReport,
  type ObservationRecord,
} from '../domain/observations'

export type ObservationEvaluation = {
  record: ObservationRecord
  report: ObservationQualityReport
}

export type NumericSummary = {
  count: number
  average: number
  minimum: number
  maximum: number
}

export type ObservationSummary = {
  total: number
  valid: number
  incomplete: number
  invalid: number
  firstObservedAt?: string
  lastObservedAt?: string
  bySource: Record<string, number>
  bySession: Record<string, number>
  numeric: Record<string, NumericSummary>
}

export type ObservationAnalysis = {
  evaluations: ObservationEvaluation[]
  summary: ObservationSummary
  latestObservation?: ObservationRecord
}

const defaultReferenceTime = '2026-08-12T00:00:00.000Z'

export function evaluateObservations(
  records: readonly ObservationRecord[],
  referenceTime = defaultReferenceTime,
): ObservationEvaluation[] {
  const seenIds = new Set<string>()

  return records.map((record) => {
    const report = validateObservation(record, { seenIds, referenceTime })
    if (record.id.trim()) {
      seenIds.add(record.id)
    }

    return {
      record: { ...record, quality: report.quality },
      report,
    }
  })
}

function increment(bucket: Record<string, number>, key: string) {
  bucket[key] = (bucket[key] ?? 0) + 1
}

export function aggregateObservations(
  evaluations: readonly ObservationEvaluation[],
): ObservationSummary {
  const bySource: Record<string, number> = {}
  const bySession: Record<string, number> = {}
  const numericValues: Record<string, number[]> = {}
  const timestamps = evaluations
    .map(({ record }) => Date.parse(record.observedAt))
    .filter((timestamp) => !Number.isNaN(timestamp))
    .sort((left, right) => left - right)

  for (const { record } of evaluations) {
    increment(bySource, record.source || 'unknown')
    increment(bySession, record.sessionId || 'unknown')

    if (record.quality !== 'valid') continue

    for (const [name, definition] of Object.entries(record.featureSet.definitions)) {
      const value = record.values[name]
      if (definition.kind !== 'numeric' || typeof value !== 'number' || !Number.isFinite(value)) continue
      numericValues[name] = [...(numericValues[name] ?? []), value]
    }
  }

  const numeric: Record<string, NumericSummary> = {}
  for (const [name, values] of Object.entries(numericValues)) {
    const total = values.reduce((sum, value) => sum + value, 0)
    numeric[name] = {
      count: values.length,
      average: total / values.length,
      minimum: Math.min(...values),
      maximum: Math.max(...values),
    }
  }

  return {
    total: evaluations.length,
    valid: evaluations.filter(({ record }) => record.quality === 'valid').length,
    incomplete: evaluations.filter(({ record }) => record.quality === 'incomplete').length,
    invalid: evaluations.filter(({ record }) => record.quality === 'invalid').length,
    firstObservedAt: timestamps.length > 0 ? new Date(timestamps[0]).toISOString() : undefined,
    lastObservedAt:
      timestamps.length > 0 ? new Date(timestamps[timestamps.length - 1]).toISOString() : undefined,
    bySource,
    bySession,
    numeric,
  }
}

export function analyzeObservations(
  records: readonly ObservationRecord[],
  referenceTime = defaultReferenceTime,
): ObservationAnalysis {
  const evaluations = evaluateObservations(records, referenceTime)
  const latestObservation = evaluations
    .filter(({ record }) => record.quality === 'valid' && !Number.isNaN(Date.parse(record.observedAt)))
    .sort((left, right) => Date.parse(right.record.observedAt) - Date.parse(left.record.observedAt))[0]?.record

  return {
    evaluations,
    summary: aggregateObservations(evaluations),
    latestObservation,
  }
}
