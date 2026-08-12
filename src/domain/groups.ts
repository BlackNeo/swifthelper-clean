import type { GroupRole } from './roles'

export type GroupStatus = 'active' | 'archived'
export type MembershipStatus = 'active' | 'suspended' | 'removed'

export type Group = {
  groupId: string
  name: string
  description?: string
  ownerId: string
  createdAt: string
  updatedAt: string
  status: GroupStatus
}

export type GroupMembership = {
  membershipId: string
  groupId: string
  userId: string
  role: GroupRole
  joinedAt: string
  status: MembershipStatus
}
