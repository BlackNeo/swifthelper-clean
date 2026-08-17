// Sprint 15 — Phase 3 : tests de robustesse du registre providers.
// Registre local et déterministe : sélection unique, désactivation, RBAC,
// audit append-only, wrappers demo-readonly sans client réseau.

import { describe, expect, test } from 'bun:test'
import {
  activeProviderOf,
  canControlReadonlyProvider,
  canViewReadonlyProvider,
  createProviderRegistry,
  disableProvider,
  recordProviderAuditEvent,
  selectProvider,
  type ProviderAuditContext,
  type ProviderAuditInput,
} from '../src/providers/registry'
import { createProviderError } from '../src/providers/errors'
import { binanceReadonlyProvider } from '../src/providers/binance-readonly'
import { okxReadonlyProvider } from '../src/providers/okx-readonly'
import { groupRoles } from '../src/domain/roles'

const context: ProviderAuditContext = {
  actorId: 'user-moderator-demo',
  occurredAt: '2026-08-01T00:00:00.000Z',
  groupId: 'group-alpha',
  sessionId: 'session-demo-active',
}

function registry() {
  return createProviderRegistry({
    okx: okxReadonlyProvider,
    binance: binanceReadonlyProvider,
  })
}

describe('Registre providers — états et sélection', () => {
  test('registre initial : aucun provider actif, audit vide', () => {
    const initial = registry()
    expect(initial.activeProvider).toBeNull()
    expect(initial.audit).toEqual([])
  })

  test('sélection d’un provider → actif + événement provider_selected', () => {
    const selected = selectProvider(registry(), 'okx', context)
    expect(selected.activeProvider).toBe('okx')
    expect(selected.audit).toHaveLength(1)
    expect(selected.audit[0].action).toBe('provider_selected')
    expect(selected.audit[0].result).toBe('accepted')
    expect(selected.audit[0].providerId).toBe('okx')
    expect(selected.audit[0].mode).toBe('demo-readonly')
    expect(selected.audit[0].source).toBe('fixture')
  })

  test('sélection unique : un second provider remplace le premier', () => {
    const selected = selectProvider(selectProvider(registry(), 'okx', context), 'binance', context)
    expect(selected.activeProvider).toBe('binance')
    expect(selected.audit).toHaveLength(2)
  })

  test('provider inconnu → registre retourné à l’identique (même référence)', () => {
    const initial = registry()
    const unchanged = selectProvider(initial, 'kraken' as 'okx', context)
    expect(unchanged).toBe(initial)
    expect(unchanged.activeProvider).toBeNull()
  })

  test('désactivation → actif null + événement provider_disabled avec l’ancien provider', () => {
    const disabled = disableProvider(selectProvider(registry(), 'binance', context), context)
    expect(disabled.activeProvider).toBeNull()
    expect(disabled.audit).toHaveLength(2)
    expect(disabled.audit[1].action).toBe('provider_disabled')
    expect(disabled.audit[1].result).toBe('informational')
    expect(disabled.audit[1].providerId).toBe('binance')
  })

  test('désactivation d’un registre sans actif → providerId par défaut okx', () => {
    const disabled = selectProvider(registry(), null, context)
    expect(disabled.activeProvider).toBeNull()
    expect(disabled.audit[0].action).toBe('provider_disabled')
    expect(disabled.audit[0].providerId).toBe('okx')
  })

  test('activeProviderOf : provider actif ou null', () => {
    expect(activeProviderOf(registry())).toBeNull()
    const selected = selectProvider(registry(), 'okx', context)
    expect(activeProviderOf(selected)?.id).toBe('okx')
    expect(activeProviderOf(selected)?.mode).toBe('demo-readonly')
  })
})

describe('Registre providers — RBAC', () => {
  test('canViewReadonlyProvider : tous les rôles', () => {
    for (const role of groupRoles) {
      expect(canViewReadonlyProvider(role)).toBe(true)
    }
  })

  test('canControlReadonlyProvider : owner/admin/moderator oui, member/viewer non', () => {
    for (const role of ['owner', 'admin', 'moderator'] as const) {
      expect(canControlReadonlyProvider(role)).toBe(true)
    }
    for (const role of ['member', 'viewer'] as const) {
      expect(canControlReadonlyProvider(role)).toBe(false)
    }
  })
})

describe('Registre providers — audit', () => {
  test('événement provider invalide → registre inchangé (même référence)', () => {
    const initial = registry()
    const input: ProviderAuditInput = {
      ...context,
      providerId: 'kraken' as 'okx',
      action: 'provider_selected',
      result: 'accepted',
    }
    const unchanged = recordProviderAuditEvent(initial, input)
    expect(unchanged).toBe(initial)
    expect(unchanged.audit).toEqual([])
  })

  test('événement provider valide → audit append-only', () => {
    const initial = registry()
    const input: ProviderAuditInput = {
      ...context,
      providerId: 'okx',
      action: 'provider_status_checked',
      result: 'accepted',
    }
    const updated = recordProviderAuditEvent(initial, input)
    expect(updated.audit).toHaveLength(1)
    expect(initial.audit).toHaveLength(0)
    expect(updated.audit[0].action).toBe('provider_status_checked')
  })
})

describe('Providers — erreurs contrôlées', () => {
  test('createProviderError : code, message fixe, mode demo-readonly, aucune valeur sensible', () => {
    const error = createProviderError('okx', 'timeout', '2026-08-01T00:00:00.000Z')
    expect(error.providerId).toBe('okx')
    expect(error.mode).toBe('demo-readonly')
    expect(error.code).toBe('timeout')
    expect(error.message).toContain('démo')
    expect(error.message).not.toMatch(/(secret|token|key|password)/i)
  })
})

describe('Wrappers demo-readonly — contrat local', () => {
  test('binance : mode demo-readonly, statut disabled, fixtures DEMO-BETA/SYN', async () => {
    expect(binanceReadonlyProvider.id).toBe('binance')
    expect(binanceReadonlyProvider.mode).toBe('demo-readonly')
    expect(await binanceReadonlyProvider.getStatus()).toBe('disabled')
    const markets = await binanceReadonlyProvider.getMarkets()
    expect(markets[0].symbol).toBe('DEMO-BETA/SYN')
    expect(markets[0].baseAsset).toBe('DEMO-BETA')
    expect(markets[0].quoteAsset).toBe('SYN')
    const balances = await binanceReadonlyProvider.getBalances()
    expect(balances[0].asset).toBe('DEMO-BETA')
    expect(balances[0].available).toBe(20)
    expect(balances[0].source).toBe('demo')
  })

  test('okx : mode demo-readonly, statut disabled, fixtures DEMO-ALPHA/SYN', async () => {
    expect(okxReadonlyProvider.id).toBe('okx')
    expect(okxReadonlyProvider.mode).toBe('demo-readonly')
    expect(await okxReadonlyProvider.getStatus()).toBe('disabled')
    const markets = await okxReadonlyProvider.getMarkets()
    expect(markets[0].symbol).toBe('DEMO-ALPHA/SYN')
    const balances = await okxReadonlyProvider.getBalances()
    expect(balances[0].asset).toBe('DEMO-ALPHA')
    expect(balances[0].available).toBe(10)
  })

  test('les méthodes async résolvent immédiatement, sans timer réel', async () => {
    const status = await okxReadonlyProvider.getStatus()
    expect(status).toBe('disabled')
  })

  test('les wrappers demo-readonly restent sans client réseau (source locale)', async () => {
    const source = await Bun.file('src/providers/demo-readonly.ts').text()
    expect(source).not.toContain('fetch(')
    expect(source).not.toContain('https://')
    expect(source).not.toContain('WebSocket')
    expect(source).toContain('demo-readonly')
  })
})
