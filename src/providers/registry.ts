import {
  appendAuditEvent,
  type AuditAction,
  type AuditLog,
  type AuditResult,
} from '../domain/audit'
import type { GroupRole } from '../domain/roles'
import { validateAuditEvent } from '../domain/audit'
import type { ReadonlyProvider, ProviderId } from './types'

export type ProviderRegistry = {
  readonly activeProvider: ProviderId | null
  readonly providers: Readonly<Record<ProviderId, ReadonlyProvider>>
  readonly audit: AuditLog
}

export type ProviderAuditContext = {
  actorId: string
  occurredAt: string
  groupId?: string
  sessionId?: string
  eventId?: string
  reason?: string
  metadata?: Record<string, string>
}

export type ProviderAuditInput = ProviderAuditContext & {
  providerId: ProviderId
  action: Extract<AuditAction, 'provider_selected' | 'provider_disabled' | 'provider_status_checked' | 'provider_observation_received' | 'provider_error'>
  result: AuditResult
}

const providerControlRoles: GroupRole[] = ['owner', 'admin', 'moderator']
const providerViewRoles: GroupRole[] = ['owner', 'admin', 'moderator', 'member', 'viewer']

export function canViewReadonlyProvider(role: GroupRole) {
  return providerViewRoles.includes(role)
}

export function canControlReadonlyProvider(role: GroupRole) {
  return providerControlRoles.includes(role)
}

export function createProviderRegistry(
  providers: Readonly<Record<ProviderId, ReadonlyProvider>>,
): ProviderRegistry {
  return {
    activeProvider: null,
    providers,
    audit: [],
  }
}

function providerEvent(input: ProviderAuditInput): Parameters<typeof appendAuditEvent>[1] {
  return {
    id: input.eventId ?? `provider-${input.action}-${input.providerId}-${input.occurredAt}`,
    occurredAt: input.occurredAt,
    actorId: input.actorId,
    groupId: input.groupId ?? 'group-alpha',
    sessionId: input.sessionId ?? 'session-demo-active',
    action: input.action,
    entityType: 'provider',
    entityId: input.providerId,
    providerId: input.providerId,
    result: input.result,
    reason: input.reason,
    metadata: input.metadata ?? { mode: 'demo-readonly' },
    source: 'fixture',
    mode: 'demo-readonly',
  }
}

export function recordProviderAuditEvent(
  registry: ProviderRegistry,
  input: ProviderAuditInput,
): ProviderRegistry {
  const event = providerEvent(input)
  if (validateAuditEvent(event).quality === 'invalid') return registry

  return {
    ...registry,
    audit: appendAuditEvent(registry.audit, event),
  }
}

export function selectProvider(
  registry: ProviderRegistry,
  providerId: ProviderId | null,
  context: ProviderAuditContext,
): ProviderRegistry {
  if (providerId !== null && !Object.prototype.hasOwnProperty.call(registry.providers, providerId)) {
    return registry
  }

  const nextRegistry: ProviderRegistry = {
    ...registry,
    activeProvider: providerId,
  }

  return recordProviderAuditEvent(nextRegistry, {
    ...context,
    providerId: providerId ?? registry.activeProvider ?? 'okx',
    action: providerId === null ? 'provider_disabled' : 'provider_selected',
    result: providerId === null ? 'informational' : 'accepted',
  })
}

export function disableProvider(
  registry: ProviderRegistry,
  context: ProviderAuditContext,
): ProviderRegistry {
  return selectProvider(registry, null, context)
}

export function activeProviderOf(registry: ProviderRegistry): ReadonlyProvider | null {
  return registry.activeProvider ? registry.providers[registry.activeProvider] : null
}
