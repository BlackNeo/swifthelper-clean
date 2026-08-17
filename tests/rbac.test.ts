// Sprint 15 — Phase 3 : tests de robustesse RBAC.
// canAccess, isStrictlyLowerRole, isHigherRole, closeSession et blockSession
// sont purs : local, déterministe, sans écriture, sans réseau et sans horloge.

import { describe, expect, test } from 'bun:test'
import { groupRoles, isHigherRole, isStrictlyLowerRole, type GroupRole } from '../src/domain/roles'
import { permissions } from '../src/domain/permissions'
import type { Group, GroupMembership } from '../src/domain/groups'
import { blockSession, closeSession, type DemoSession } from '../src/domain/sessions'
import { canAccess, type AccessContext } from '../src/lib/access-control'

const activeGroup: Group = {
  groupId: 'group-alpha',
  name: 'Alpha',
  ownerId: 'user-owner',
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
  status: 'active',
}

const archivedGroup: Group = { ...activeGroup, groupId: 'group-archive', status: 'archived' }

function membership(role: GroupRole, groupId = 'group-alpha'): GroupMembership {
  return {
    membershipId: `membership-${role}`,
    groupId,
    userId: `user-${role}`,
    role,
    joinedAt: '2026-08-01T00:00:00.000Z',
    status: 'active',
  }
}

function context(overrides: Partial<AccessContext> = {}): AccessContext {
  return { group: activeGroup, ...overrides }
}

function session(overrides: Partial<DemoSession> = {}): DemoSession {
  return {
    sessionId: 'session-001',
    groupId: 'group-alpha',
    startedAt: '2026-08-01T00:00:00.000Z',
    mode: 'demo',
    status: 'active',
    createdBy: 'user-member',
    metadata: {},
    ...overrides,
  }
}

const RANKED_ROLES: GroupRole[] = ['viewer', 'member', 'moderator', 'admin', 'owner']

describe('RBAC — rôles et hiérarchie', () => {
  test('groupRoles expose exactement les 5 rôles', () => {
    expect(groupRoles).toEqual(['owner', 'admin', 'moderator', 'member', 'viewer'])
  })

  test('hiérarchie stricte : rôle strictement inférieur uniquement', () => {
    for (let i = 0; i < RANKED_ROLES.length; i++) {
      for (let j = 0; j < RANKED_ROLES.length; j++) {
        expect(isStrictlyLowerRole(RANKED_ROLES[i], RANKED_ROLES[j])).toBe(i < j)
      }
    }
  })

  test('isHigherRole : symétrie inverse de la hiérarchie', () => {
    for (let i = 0; i < RANKED_ROLES.length; i++) {
      for (let j = 0; j < RANKED_ROLES.length; j++) {
        expect(isHigherRole(RANKED_ROLES[i], RANKED_ROLES[j])).toBe(i > j)
      }
    }
  })

  test('permissions expose exactement les 15 permissions', () => {
    expect(permissions).toEqual([
      'group.view',
      'group.update',
      'group.archive',
      'group.restore',
      'member.view',
      'member.invite',
      'member.remove',
      'role.view',
      'role.assign',
      'session.view',
      'session.create',
      'session.close',
      'session.block',
      'settings.view',
      'settings.update',
    ])
  })
})

describe('RBAC — permissions de lecture', () => {
  for (const permission of ['group.view', 'member.view', 'role.view'] as const) {
    test(`${permission} : accordée à tous les rôles`, () => {
      for (const role of groupRoles) {
        expect(canAccess(role, permission, context())).toBe(true)
      }
    })
  }

  test('settings.view : owner/admin/moderator uniquement', () => {
    for (const role of ['owner', 'admin', 'moderator'] as const) {
      expect(canAccess(role, 'settings.view', context())).toBe(true)
    }
    for (const role of ['member', 'viewer'] as const) {
      expect(canAccess(role, 'settings.view', context())).toBe(false)
    }
  })
})

describe('RBAC — permissions d’écriture', () => {
  for (const permission of ['group.update', 'settings.update', 'member.invite'] as const) {
    test(`${permission} : owner/admin uniquement, refus par défaut`, () => {
      expect(canAccess('owner', permission, context())).toBe(true)
      expect(canAccess('admin', permission, context())).toBe(true)
      for (const role of ['moderator', 'member', 'viewer'] as const) {
        expect(canAccess(role, permission, context())).toBe(false)
      }
    })
  }
})

describe('RBAC — archivage et restauration', () => {
  test('group.archive : owner sur groupe actif uniquement', () => {
    expect(canAccess('owner', 'group.archive', context())).toBe(true)
    expect(canAccess('owner', 'group.archive', context({ group: archivedGroup }))).toBe(false)
    expect(canAccess('admin', 'group.archive', context())).toBe(false)
  })

  test('group.restore : owner sur groupe archivé uniquement', () => {
    expect(canAccess('owner', 'group.restore', context({ group: archivedGroup }))).toBe(true)
    expect(canAccess('owner', 'group.restore', context())).toBe(false)
    expect(canAccess('admin', 'group.restore', context({ group: archivedGroup }))).toBe(false)
  })
})

describe('RBAC — member.remove', () => {
  test('la cible owner ne peut jamais être retirée', () => {
    expect(
      canAccess('owner', 'member.remove', context({ targetMembership: membership('owner') })),
    ).toBe(false)
    expect(
      canAccess('admin', 'member.remove', context({ targetMembership: membership('owner') })),
    ).toBe(false)
  })

  test('refus par défaut sans cible, et cible hors groupe', () => {
    expect(canAccess('owner', 'member.remove', context())).toBe(false)
    expect(
      canAccess('owner', 'member.remove', context({ targetMembership: membership('member', 'group-other') })),
    ).toBe(false)
  })

  test('owner retire un member ; admin retire un member mais pas un admin', () => {
    expect(
      canAccess('owner', 'member.remove', context({ targetMembership: membership('member') })),
    ).toBe(true)
    expect(
      canAccess('admin', 'member.remove', context({ targetMembership: membership('member') })),
    ).toBe(true)
    expect(
      canAccess('admin', 'member.remove', context({ targetMembership: membership('admin') })),
    ).toBe(false)
  })
})

describe('RBAC — role.assign', () => {
  test('attribution d’un rôle strictement inférieur, cible du même groupe', () => {
    expect(
      canAccess('admin', 'role.assign', context({ targetMembership: membership('member'), targetRole: 'member' })),
    ).toBe(true)
    expect(
      canAccess('member', 'role.assign', context({ targetMembership: membership('viewer'), targetRole: 'viewer' })),
    ).toBe(true)
  })

  test('interdiction d’attribuer un rôle égal ou supérieur', () => {
    expect(
      canAccess('admin', 'role.assign', context({ targetMembership: membership('admin'), targetRole: 'admin' })),
    ).toBe(false)
    expect(
      canAccess('admin', 'role.assign', context({ targetMembership: membership('member'), targetRole: 'owner' })),
    ).toBe(false)
  })

  test('refus par défaut : cible absente ou hors groupe', () => {
    expect(canAccess('owner', 'role.assign', context())).toBe(false)
    expect(
      canAccess('owner', 'role.assign', context({ targetMembership: membership('member', 'group-other'), targetRole: 'member' })),
    ).toBe(false)
  })
})

describe('RBAC — sessions', () => {
  test('session.view : même groupe, sans groupId, ou sans session', () => {
    expect(canAccess('viewer', 'session.view', context({ session: session() }))).toBe(true)
    expect(canAccess('viewer', 'session.view', context({ session: session({ groupId: undefined }) }))).toBe(true)
    expect(canAccess('viewer', 'session.view', context())).toBe(true)
  })

  test('session.view : session d’un autre groupe refusée', () => {
    expect(
      canAccess('viewer', 'session.view', context({ session: session({ groupId: 'group-other' }) })),
    ).toBe(false)
  })

  test('session.create : groupe actif, owner → member ; viewer ou groupe archivé refusés', () => {
    for (const role of ['owner', 'admin', 'moderator', 'member'] as const) {
      expect(canAccess(role, 'session.create', context())).toBe(true)
    }
    expect(canAccess('viewer', 'session.create', context())).toBe(false)
    expect(canAccess('owner', 'session.create', context({ group: archivedGroup }))).toBe(false)
  })

  test('session.close : créateur, ou owner/admin/moderator', () => {
    expect(
      canAccess('member', 'session.close', context({ session: session(), actorUserId: 'user-member' })),
    ).toBe(true)
    expect(
      canAccess('owner', 'session.close', context({ session: session() })),
    ).toBe(true)
  })

  test('session.close : membre non créateur ou session non active refusés', () => {
    expect(
      canAccess('member', 'session.close', context({ session: session(), actorUserId: 'user-other' })),
    ).toBe(false)
    expect(
      canAccess('member', 'session.close', context({ session: session({ status: 'closed' }), actorUserId: 'user-member' })),
    ).toBe(false)
  })

  test('session.block : owner/admin/moderator avec raison obligatoire', () => {
    expect(
      canAccess('owner', 'session.block', context({ session: session(), reason: 'Comportement anormal.' })),
    ).toBe(true)
    expect(
      canAccess('moderator', 'session.block', context({ session: session(), reason: 'Raison.' })),
    ).toBe(true)
  })

  test('session.block : raison absente, membre ou session non active refusés', () => {
    expect(canAccess('owner', 'session.block', context({ session: session() }))).toBe(false)
    expect(
      canAccess('member', 'session.block', context({ session: session(), reason: 'Raison.' })),
    ).toBe(false)
    expect(
      canAccess('owner', 'session.block', context({ session: session({ status: 'blocked' }), reason: 'Raison.' })),
    ).toBe(false)
  })
})

describe('RBAC — transitions de session', () => {
  test('closeSession : active → closed avec endedAt', () => {
    const result = closeSession(session(), '2026-08-01T01:00:00.000Z')
    expect(result.changed).toBe(true)
    expect(result.session.status).toBe('closed')
    expect(result.session.endedAt).toBe('2026-08-01T01:00:00.000Z')
  })

  test('closeSession : session non active → aucune transition + erreur', () => {
    const closed = session({ status: 'closed', endedAt: '2026-08-01T01:00:00.000Z' })
    const result = closeSession(closed, '2026-08-01T02:00:00.000Z')
    expect(result.changed).toBe(false)
    expect(result.session).toBe(closed)
    expect(result.error).toBe('Only an active session can be closed.')
  })

  test('blockSession : active + raison → blocked avec blockReason', () => {
    const result = blockSession(session(), '  Comportement anormal.  ', '2026-08-01T01:00:00.000Z')
    expect(result.changed).toBe(true)
    expect(result.session.status).toBe('blocked')
    expect(result.session.blockReason).toBe('Comportement anormal.')
    expect(result.session.endedAt).toBe('2026-08-01T01:00:00.000Z')
  })

  test('blockSession : raison obligatoire (vide ou espaces) → erreur, aucune transition', () => {
    const active = session()
    const result = blockSession(active, '   ', '2026-08-01T01:00:00.000Z')
    expect(result.changed).toBe(false)
    expect(result.session).toBe(active)
    expect(result.error).toBe('A blocking reason is required.')
  })

  test('blockSession : session non active → erreur, aucune transition', () => {
    const closed = session({ status: 'closed' })
    const result = blockSession(closed, 'Raison.', '2026-08-01T01:00:00.000Z')
    expect(result.changed).toBe(false)
    expect(result.session).toBe(closed)
    expect(result.error).toBe('Only an active session can be blocked.')
  })
})
