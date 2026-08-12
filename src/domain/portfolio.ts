import type { ObservationQuality } from './observations'

export const dataModes = ['demo', 'test', 'observe'] as const
export type DataMode = (typeof dataModes)[number]

export const dataSources = ['synthetic', 'fixture', 'manual-test'] as const
export type DataSource = (typeof dataSources)[number]

export type PortfolioStatus = 'active' | 'archived'

export type DataProvenance = {
  source: string
  mode: DataMode
  createdAt: string
  observedAt?: string
  sessionId?: string
  transformation?: string
  reference: string
}

export type Portfolio = {
  id: string
  ownerId?: string
  groupId?: string
  mode: DataMode
  currency: string
  label: string
  createdAt: string
  updatedAt: string
  status: PortfolioStatus
  source: string
}

export type AssetBalance = {
  portfolioId: string
  asset: string
  quantity: number
  valuation?: number
  valuationCurrency: string
  observedAt: string
  source: string
  quality: ObservationQuality
}

export type PortfolioSnapshot = {
  readonly id: string
  readonly portfolioId: string
  readonly capturedAt: string
  readonly mode: DataMode
  readonly totalValue: number
  readonly currency: string
  readonly balances: readonly AssetBalance[]
  readonly source: string
  readonly provenance: DataProvenance
  readonly quality: ObservationQuality
}

export type Allocation = {
  portfolioId: string
  asset: string
  quantity: number
  percentage: number
  asOf: string
  source: string
}

export type ValidationIssueCode =
  | 'missing_id'
  | 'missing_owner_or_group'
  | 'missing_field'
  | 'invalid_mode'
  | 'invalid_source'
  | 'invalid_status'
  | 'invalid_date'
  | 'invalid_number'
  | 'negative_number'
  | 'invalid_percentage'
  | 'invalid_quality'
  | 'missing_provenance'
  | 'sensitive_metadata'

export type ValidationIssue = {
  code: ValidationIssueCode
  message: string
  field?: string
}

export type ValidationReport = {
  quality: ObservationQuality
  issues: ValidationIssue[]
}

const modes = new Set<string>(dataModes)
const sources = new Set<string>(dataSources)
const qualities = new Set<string>(['valid', 'incomplete', 'invalid'])
const sensitiveKey = /(secret|token|key|password|credential|api)/i

function validationIssue(
  code: ValidationIssueCode,
  message: string,
  field?: string,
): ValidationIssue {
  return { code, message, field }
}

function hasText(value: string) {
  return Boolean(value.trim())
}

function validDate(value: string) {
  return hasText(value) && !Number.isNaN(Date.parse(value))
}

function validNumber(value: number) {
  return Number.isFinite(value)
}

function finish(invalid: ValidationIssue[], incomplete: ValidationIssue[]): ValidationReport {
  return {
    quality: invalid.length > 0 ? 'invalid' : incomplete.length > 0 ? 'incomplete' : 'valid',
    issues: [...invalid, ...incomplete],
  }
}

export function validatePortfolio(portfolio: Portfolio): ValidationReport {
  const invalid: ValidationIssue[] = []
  const incomplete: ValidationIssue[] = []
  if (!hasText(portfolio.id)) invalid.push(validationIssue('missing_id', 'Portfolio id is required.', 'id'))
  if (!hasText(portfolio.ownerId ?? '') && !hasText(portfolio.groupId ?? '')) {
    invalid.push(validationIssue('missing_owner_or_group', 'Portfolio ownerId or groupId is required.', 'ownerId'))
  }
  if (!modes.has(portfolio.mode)) invalid.push(validationIssue('invalid_mode', 'Portfolio mode is not allowed.', 'mode'))
  if (!sources.has(portfolio.source)) invalid.push(validationIssue('invalid_source', 'Portfolio source is not allowed.', 'source'))
  if (!['active', 'archived'].includes(portfolio.status)) invalid.push(validationIssue('invalid_status', 'Portfolio status is not allowed.', 'status'))
  for (const [field, value] of Object.entries({ currency: portfolio.currency, label: portfolio.label })) {
    if (!hasText(value)) incomplete.push(validationIssue('missing_field', `${field} is required.`, field))
  }
  if (!validDate(portfolio.createdAt)) invalid.push(validationIssue('invalid_date', 'Portfolio createdAt is invalid.', 'createdAt'))
  if (!validDate(portfolio.updatedAt)) invalid.push(validationIssue('invalid_date', 'Portfolio updatedAt is invalid.', 'updatedAt'))
  return finish(invalid, incomplete)
}

export function validateAssetBalance(balance: AssetBalance): ValidationReport {
  const invalid: ValidationIssue[] = []
  const incomplete: ValidationIssue[] = []
  if (!hasText(balance.portfolioId)) invalid.push(validationIssue('missing_field', 'portfolioId is required.', 'portfolioId'))
  if (!hasText(balance.asset)) invalid.push(validationIssue('missing_field', 'asset is required.', 'asset'))
  if (!validNumber(balance.quantity)) invalid.push(validationIssue('invalid_number', 'quantity must be finite.', 'quantity'))
  if (balance.quantity < 0) invalid.push(validationIssue('negative_number', 'quantity cannot be negative.', 'quantity'))
  if (balance.valuation !== undefined && !validNumber(balance.valuation)) invalid.push(validationIssue('invalid_number', 'valuation must be finite.', 'valuation'))
  if (balance.valuation !== undefined && balance.valuation < 0) invalid.push(validationIssue('negative_number', 'valuation cannot be negative.', 'valuation'))
  if (!hasText(balance.valuationCurrency)) incomplete.push(validationIssue('missing_field', 'valuationCurrency is required.', 'valuationCurrency'))
  if (!validDate(balance.observedAt)) invalid.push(validationIssue('invalid_date', 'observedAt is invalid.', 'observedAt'))
  if (!sources.has(balance.source)) invalid.push(validationIssue('invalid_source', 'Balance source is not allowed.', 'source'))
  if (!qualities.has(balance.quality)) invalid.push(validationIssue('invalid_quality', 'Balance quality is not allowed.', 'quality'))
  return finish(invalid, incomplete)
}

export function validatePortfolioSnapshot(snapshot: PortfolioSnapshot): ValidationReport {
  const invalid: ValidationIssue[] = []
  const incomplete: ValidationIssue[] = []
  if (!hasText(snapshot.id)) invalid.push(validationIssue('missing_id', 'Snapshot id is required.', 'id'))
  if (!hasText(snapshot.portfolioId)) invalid.push(validationIssue('missing_field', 'portfolioId is required.', 'portfolioId'))
  if (!validDate(snapshot.capturedAt)) invalid.push(validationIssue('invalid_date', 'capturedAt is invalid.', 'capturedAt'))
  if (!modes.has(snapshot.mode)) invalid.push(validationIssue('invalid_mode', 'Snapshot mode is not allowed.', 'mode'))
  if (!validNumber(snapshot.totalValue)) invalid.push(validationIssue('invalid_number', 'totalValue must be finite.', 'totalValue'))
  if (snapshot.totalValue < 0) invalid.push(validationIssue('negative_number', 'totalValue cannot be negative.', 'totalValue'))
  if (!hasText(snapshot.currency)) incomplete.push(validationIssue('missing_field', 'currency is required.', 'currency'))
  if (snapshot.balances.length === 0) incomplete.push(validationIssue('missing_field', 'At least one balance is expected.', 'balances'))
  if (!sources.has(snapshot.source)) invalid.push(validationIssue('invalid_source', 'Snapshot source is not allowed.', 'source'))
  if (!qualities.has(snapshot.quality)) invalid.push(validationIssue('invalid_quality', 'Snapshot quality is not allowed.', 'quality'))
  if (!hasText(snapshot.provenance.reference) || !hasText(snapshot.provenance.source)) {
    invalid.push(validationIssue('missing_provenance', 'Snapshot provenance is required.', 'provenance'))
  }
  return finish(invalid, incomplete)
}

export function validateAllocation(allocation: Allocation): ValidationReport {
  const invalid: ValidationIssue[] = []
  const incomplete: ValidationIssue[] = []
  if (!hasText(allocation.portfolioId)) invalid.push(validationIssue('missing_field', 'portfolioId is required.', 'portfolioId'))
  if (!hasText(allocation.asset)) invalid.push(validationIssue('missing_field', 'asset is required.', 'asset'))
  if (!validNumber(allocation.quantity)) invalid.push(validationIssue('invalid_number', 'quantity must be finite.', 'quantity'))
  if (allocation.quantity < 0) invalid.push(validationIssue('negative_number', 'quantity cannot be negative.', 'quantity'))
  if (!validNumber(allocation.percentage) || allocation.percentage < 0 || allocation.percentage > 100) {
    invalid.push(validationIssue('invalid_percentage', 'percentage must be between 0 and 100.', 'percentage'))
  }
  if (!validDate(allocation.asOf)) invalid.push(validationIssue('invalid_date', 'asOf is invalid.', 'asOf'))
  if (!sources.has(allocation.source)) invalid.push(validationIssue('invalid_source', 'Allocation source is not allowed.', 'source'))
  return finish(invalid, incomplete)
}

export function validateMetadata(metadata: Record<string, string>): ValidationReport {
  const issues = Object.keys(metadata)
    .filter((key) => sensitiveKey.test(key))
    .map((key) => validationIssue('sensitive_metadata', `Metadata key ${key} is not allowed.`, key))
  return finish(issues, [])
}

export function createPortfolioSnapshot(snapshot: PortfolioSnapshot): PortfolioSnapshot {
  return Object.freeze({ ...snapshot, balances: Object.freeze([...snapshot.balances]) })
}
