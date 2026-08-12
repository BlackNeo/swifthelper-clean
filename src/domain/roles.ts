export const groupRoles = ['owner', 'admin', 'moderator', 'member', 'viewer'] as const

export type GroupRole = (typeof groupRoles)[number]

const roleRank: Record<GroupRole, number> = {
  viewer: 1,
  member: 2,
  moderator: 3,
  admin: 4,
  owner: 5,
}

export function isStrictlyLowerRole(role: GroupRole, actorRole: GroupRole) {
  return roleRank[role] < roleRank[actorRole]
}

export function isHigherRole(role: GroupRole, otherRole: GroupRole) {
  return roleRank[role] > roleRank[otherRole]
}
