import type { Group, GroupMembership } from '../domain/groups'
import type { Permission } from '../domain/permissions'
import type { GroupRole } from '../domain/roles'
import type { DemoSession } from '../domain/sessions'
import { isStrictlyLowerRole } from '../domain/roles'

export type AccessContext = {
  group: Group
  actorUserId?: string
  targetMembership?: GroupMembership
  targetRole?: GroupRole
  session?: DemoSession
  reason?: string
}

const allGroupRoles: GroupRole[] = ['owner', 'admin', 'moderator', 'member', 'viewer']
const settingsViewRoles: GroupRole[] = ['owner', 'admin', 'moderator']
const sessionCreateRoles: GroupRole[] = ['owner', 'admin', 'moderator', 'member']
const sessionBlockRoles: GroupRole[] = ['owner', 'admin', 'moderator']

function hasRole(role: GroupRole, roles: GroupRole[]) {
  return roles.includes(role)
}

function hasMatchingSession(context: AccessContext) {
  return Boolean(
    context.session &&
      (!context.session.groupId || context.session.groupId === context.group.groupId),
  )
}

export function canAccess(
  role: GroupRole,
  permission: Permission,
  context: AccessContext,
): boolean {
  switch (permission) {
    case 'group.view':
    case 'member.view':
    case 'role.view':
      return hasRole(role, allGroupRoles)
    case 'group.update':
    case 'settings.update':
      return role === 'owner' || role === 'admin'
    case 'group.archive':
      return role === 'owner' && context.group.status === 'active'
    case 'group.restore':
      return role === 'owner' && context.group.status === 'archived'
    case 'member.invite':
      return role === 'owner' || role === 'admin'
    case 'member.remove':
      if (!context.targetMembership || context.targetMembership.groupId !== context.group.groupId) {
        return false
      }
      if (context.targetMembership.role === 'owner') {
        return false
      }
      return role === 'owner' || (role === 'admin' && context.targetMembership.role !== 'admin')
    case 'role.assign':
      return Boolean(
        context.targetMembership &&
          context.targetMembership.groupId === context.group.groupId &&
          context.targetRole &&
          isStrictlyLowerRole(context.targetMembership.role, role) &&
          isStrictlyLowerRole(context.targetRole, role),
      )
    case 'session.view':
      return hasMatchingSession(context) || !context.session
    case 'session.create':
      return context.group.status === 'active' && hasRole(role, sessionCreateRoles)
    case 'session.close':
      return Boolean(
        context.session?.status === 'active' &&
          hasMatchingSession(context) &&
          (hasRole(role, ['owner', 'admin', 'moderator']) ||
            context.actorUserId === context.session.createdBy),
      )
    case 'session.block':
      return Boolean(
        context.session?.status === 'active' &&
          hasMatchingSession(context) &&
          hasRole(role, sessionBlockRoles) &&
          context.reason?.trim(),
      )
    case 'settings.view':
      return hasRole(role, settingsViewRoles)
  }
}
