import { describe, expect, test } from 'bun:test'
import {
  canExecuteClientOrders,
  canGiveGoNoGoAdvice,
  canManageUsers,
  canSeeFullStrategy,
  canSelectPairs,
  findUser,
  requireRole,
  userRoles,
  type UserRole,
} from '../src/lib/users'

describe('Rôles utilisateurs', () => {
  test('les six rôles d’application existent', () => {
    expect(userRoles).toEqual(['god_mode', 'super_admin', 'admin', 'pro', 'trader', 'viewer'])
  })

  test('le compte God Mode zsd existe avec le rôle god_mode', () => {
    const user = findUser('zsd')
    expect(user?.identifier).toBe('zsd')
    expect(user?.role).toBe('god_mode')
    expect(user?.pinHash).toMatch(/^[0-9a-f]{64}$/)
  })

  test('requireRole respecte la hiérarchie', () => {
    const cases: [UserRole, UserRole, boolean][] = [
      ['god_mode', 'god_mode', true],
      ['god_mode', 'super_admin', true],
      ['super_admin', 'god_mode', false],
      ['super_admin', 'admin', true],
      ['admin', 'super_admin', false],
      ['admin', 'pro', true],
      ['pro', 'admin', false],
      ['pro', 'trader', true],
      ['trader', 'pro', false],
      ['trader', 'viewer', true],
      ['viewer', 'trader', false],
    ]
    for (const [role, minimum, expected] of cases) {
      expect(requireRole(role, minimum), `${role} >= ${minimum}`).toBe(expected)
    }
  })
})

describe('Capacités par rôle', () => {
  test('God Mode seul voit la stratégie complète', () => {
    expect(canSeeFullStrategy('god_mode')).toBe(true)
    expect(canSeeFullStrategy('super_admin')).toBe(false)
    expect(canSeeFullStrategy('pro')).toBe(false)
  })

  test('Super-Admin et God Mode peuvent gérer les utilisateurs', () => {
    expect(canManageUsers('super_admin')).toBe(true)
    expect(canManageUsers('god_mode')).toBe(true)
    expect(canManageUsers('admin')).toBe(false)
    expect(canManageUsers('pro')).toBe(false)
  })

  test('Pro et au-dessus peuvent sélectionner des paires et conseiller un go/no-go', () => {
    expect(canSelectPairs('pro')).toBe(true)
    expect(canSelectPairs('trader')).toBe(false)
    expect(canGiveGoNoGoAdvice('pro')).toBe(true)
    expect(canGiveGoNoGoAdvice('viewer')).toBe(false)
  })

  test('aucun rôle ne peut exécuter d’ordres sur des comptes clients', () => {
    for (const role of userRoles) {
      expect(canExecuteClientOrders(role), role).toBe(false)
    }
  })
})
