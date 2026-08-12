import { appendAuditEvent, type AuditEvent, type AuditLog } from '../domain/audit'
import { createPortfolioSnapshot, type Allocation, type AssetBalance, type Portfolio, type PortfolioSnapshot } from '../domain/portfolio'

const provenance = {
  source: 'fixture',
  mode: 'demo' as const,
  createdAt: '2026-08-12T09:00:00.000Z',
  observedAt: '2026-08-12T09:00:00.000Z',
  sessionId: 'session-demo-active',
  transformation: 'portfolio-fixture-normalization-v1',
  reference: 'sprint-07-virtual-portfolio-a',
}

export const demoPortfolios: Portfolio[] = [
  {
    id: 'portfolio-demo-001',
    ownerId: 'user-001',
    groupId: 'group-alpha',
    mode: 'demo',
    currency: 'SYN',
    label: 'Portefeuille virtuel de démonstration',
    createdAt: '2026-08-12T08:00:00.000Z',
    updatedAt: '2026-08-12T09:00:00.000Z',
    status: 'active',
    source: 'fixture',
  },
  {
    id: 'portfolio-archive-001',
    ownerId: 'user-007',
    groupId: 'group-archive',
    mode: 'demo',
    currency: 'SYN',
    label: 'Portefeuille virtuel archivé',
    createdAt: '2026-08-11T08:00:00.000Z',
    updatedAt: '2026-08-11T09:00:00.000Z',
    status: 'archived',
    source: 'fixture',
  },
]

export const demoBalances: AssetBalance[] = [
  {
    portfolioId: 'portfolio-demo-001',
    asset: 'SYN-ALPHA',
    quantity: 12.5,
    valuation: 700,
    valuationCurrency: 'SYN',
    observedAt: '2026-08-12T09:00:00.000Z',
    source: 'fixture',
    quality: 'valid',
  },
  {
    portfolioId: 'portfolio-demo-001',
    asset: 'SYN-BETA',
    quantity: 30,
    valuation: 300,
    valuationCurrency: 'SYN',
    observedAt: '2026-08-12T09:00:00.000Z',
    source: 'synthetic',
    quality: 'valid',
  },
  {
    portfolioId: 'portfolio-demo-001',
    asset: 'SYN-GAMMA',
    quantity: 0,
    valuation: 0,
    valuationCurrency: 'SYN',
    observedAt: '2026-08-12T09:00:00.000Z',
    source: 'manual-test',
    quality: 'incomplete',
  },
]

const validSnapshot: PortfolioSnapshot = createPortfolioSnapshot({
  id: 'snapshot-demo-001',
  portfolioId: 'portfolio-demo-001',
  capturedAt: '2026-08-12T09:00:00.000Z',
  mode: 'demo',
  totalValue: 1000,
  currency: 'SYN',
  balances: demoBalances,
  source: 'fixture',
  provenance,
  quality: 'valid',
})

export const demoSnapshots: PortfolioSnapshot[] = [
  validSnapshot,
  createPortfolioSnapshot({
    id: 'snapshot-demo-incomplete-001',
    portfolioId: 'portfolio-demo-001',
    capturedAt: '2026-08-12T08:30:00.000Z',
    mode: 'demo',
    totalValue: 1000,
    currency: 'SYN',
    balances: [],
    source: 'fixture',
    provenance: { ...provenance, reference: '' },
    quality: 'incomplete',
  }),
]

export const demoAllocations: Allocation[] = [
  { portfolioId: 'portfolio-demo-001', asset: 'SYN-ALPHA', quantity: 12.5, percentage: 70, asOf: '2026-08-12T09:00:00.000Z', source: 'fixture' },
  { portfolioId: 'portfolio-demo-001', asset: 'SYN-BETA', quantity: 30, percentage: 30, asOf: '2026-08-12T09:00:00.000Z', source: 'synthetic' },
]

const auditEvents: AuditEvent[] = [
  { id: 'audit-001', occurredAt: '2026-08-12T09:01:00.000Z', actorId: 'user-004', groupId: 'group-alpha', sessionId: 'session-demo-active', action: 'group.view', entityType: 'group', entityId: 'group-alpha', result: 'accepted', metadata: { fixture: 'sprint-07' }, source: 'fixture', mode: 'demo' },
  { id: 'audit-002', occurredAt: '2026-08-12T09:02:00.000Z', actorId: 'user-004', groupId: 'group-alpha', sessionId: 'session-demo-active', action: 'portfolio.view', entityType: 'portfolio', entityId: 'portfolio-demo-001', result: 'accepted', metadata: { fixture: 'sprint-07' }, source: 'fixture', mode: 'demo' },
  { id: 'audit-003', occurredAt: '2026-08-12T09:03:00.000Z', actorId: 'user-004', groupId: 'group-alpha', sessionId: 'session-demo-active', action: 'snapshot.view', entityType: 'snapshot', entityId: 'snapshot-demo-001', result: 'informational', metadata: { fixture: 'sprint-07' }, source: 'fixture', mode: 'demo' },
  { id: 'audit-004', occurredAt: '2026-08-12T09:04:00.000Z', actorId: 'user-006', groupId: 'group-alpha', sessionId: 'session-demo-active', action: 'portfolio.view', entityType: 'portfolio', entityId: 'portfolio-demo-001', result: 'rejected', reason: 'Fixture de visibilité refusée pour test.', metadata: { fixture: 'sprint-07' }, source: 'fixture', mode: 'demo' },
  { id: 'audit-005', occurredAt: '2026-08-12T09:05:00.000Z', actorId: 'user-004', groupId: 'group-alpha', sessionId: 'session-demo-active', action: 'demo.filter', entityType: 'demo', entityId: 'demo-runtime', result: 'blocked', reason: 'Filtre hors périmètre financier.', metadata: { fixture: 'sprint-07' }, source: 'fixture', mode: 'demo' },
  { id: 'audit-006', occurredAt: '2026-08-12T09:06:00.000Z', actorId: 'user-004', groupId: 'group-alpha', sessionId: 'session-demo-active', action: 'guardrail.view', entityType: 'guardrail', entityId: 'demo-guardrails', result: 'accepted', metadata: { fixture: 'sprint-07' }, source: 'fixture', mode: 'demo' },
  { id: 'audit-007', occurredAt: '2026-08-12T09:07:00.000Z', actorId: 'user-004', groupId: 'group-alpha', sessionId: 'session-demo-active', action: 'demo.stop', entityType: 'demo', entityId: 'demo-runtime', result: 'accepted', reason: 'Arrêt manuel de fixture.', metadata: { fixture: 'sprint-07' }, source: 'fixture', mode: 'demo' },
]

export const demoAuditLog: AuditLog = auditEvents.reduce<AuditLog>(
  (log, event) => appendAuditEvent(log, event),
  [],
)
