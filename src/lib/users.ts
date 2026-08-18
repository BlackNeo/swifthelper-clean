// Rôles d'application pour l'authentification par PIN.
//
// Distincts des rôles de groupe (`src/domain/roles.ts`) : ici il s'agit du
// niveau d'accès au produit SaaS. Hiérarchie :
//   viewer < trader < pro < admin < super_admin < god_mode.
//
// Module pur et déterministe : aucune horloge, aucun aléa, aucun réseau.

export const userRoles = [
  'god_mode',
  'super_admin',
  'admin',
  'pro',
  'trader',
  'viewer',
] as const

export type UserRole = (typeof userRoles)[number]

const roleRank: Record<UserRole, number> = {
  viewer: 1,
  trader: 2,
  pro: 3,
  admin: 4,
  super_admin: 5,
  god_mode: 6,
}

export type User = {
  identifier: string
  role: UserRole
  label: string
  // Hachage SHA-256(salt + PIN) : le PIN n'est jamais stocké en clair.
  pinHash: string
}

export const users: readonly User[] = [
  {
    identifier: 'zsd',
    role: 'god_mode',
    label: 'God Mode',
    pinHash: 'c87ead7ede28ab5079a88884e26a47f05c248ed08c6aca7c255b30f19220bc8b',
  },
  {
    identifier: 'super-admin-demo',
    role: 'super_admin',
    label: 'Super-Admin (démo)',
    pinHash: '5fa1e9d59166d07bd3c7fa04b7908cd72fcb9ada31c7449c7ef2739d25d8deba',
  },
  {
    identifier: 'admin-demo',
    role: 'admin',
    label: 'Admin (démo)',
    pinHash: '8f07798983b1c110b5d1ad3e6a509c33b67fd413fc312b93edcbd96f9ea36692',
  },
  {
    identifier: 'pro-demo',
    role: 'pro',
    label: 'Pro (démo)',
    pinHash: '8520fa98110f3275ba6bca1e5e37d8c2584d3a1545fc11d5e1765b19096d1cf0',
  },
  {
    identifier: 'trader-demo',
    role: 'trader',
    label: 'Trader (démo)',
    pinHash: 'ddb9664518fe948cedb7a0ba659c25c367c71199f0ba0856a34bad7a638052c8',
  },
  {
    identifier: 'viewer-demo',
    role: 'viewer',
    label: 'Viewer (démo)',
    pinHash: 'ec8786f6bc843336fcd7e27af68d6dbaab0aa182028c941524eea3321d6013a3',
  },
]

export function findUser(identifier: string): User | undefined {
  return users.find((user) => user.identifier === identifier)
}

// « Middleware » d'autorisation, exprimé en fonction pure (aucun serveur
// d'exécution dans cette base : le filtrage se fait côté logique et côté UI).
export function requireRole(role: UserRole, minimum: UserRole): boolean {
  return roleRank[role] >= roleRank[minimum]
}

export function isHigherRole(role: UserRole, other: UserRole): boolean {
  return roleRank[role] > roleRank[other]
}

// ---------------------------------------------------------------------------
// Capacités administratives et garde-fous de rôle.
// ---------------------------------------------------------------------------

// God Mode seul voit le cœur de stratégie complet (Sentinel/Selector/Risk/ML).
export function canSeeFullStrategy(role: UserRole): boolean {
  return role === 'god_mode'
}

// Super-Admin (rôle technique) gère les utilisateurs et les rôles ; God Mode,
// disposant d'un accès complet, peut aussi administrer. Les autres ne peuvent pas.
export function canManageUsers(role: UserRole): boolean {
  return requireRole(role, 'super_admin')
}

// La sélection de paires (8 paires) et le go/no-go « conseil » sont réservés
// aux rôles Pro et supérieurs. L'utilisateur reste seul décisionnaire.
export function canSelectPairs(role: UserRole): boolean {
  return requireRole(role, 'pro')
}

export function canGiveGoNoGoAdvice(role: UserRole): boolean {
  return requireRole(role, 'pro')
}

// Interdiction stricte : AUCUN rôle ne peut exécuter d'ordres sur des comptes
// clients. En v1.0.0, rien n'est exécutable (`executionAllowed: false` partout).
export function canExecuteClientOrders(_role: UserRole): boolean {
  return false
}
