import type { Group, GroupMembership } from '../domain/groups'
import type { DemoSession } from '../domain/sessions'

export const demoGroups: Group[] = [
  {
    groupId: 'group-alpha',
    name: 'Atlas Demo Group',
    description: 'Fixture locale fictive pour vérifier les accès de groupe.',
    ownerId: 'user-001',
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
    status: 'active',
  },
  {
    groupId: 'group-archive',
    name: 'Archive Demo Group',
    description: 'Fixture locale fictive en lecture seule après archivage.',
    ownerId: 'user-007',
    createdAt: '2026-01-11T09:00:00.000Z',
    updatedAt: '2026-01-12T09:00:00.000Z',
    status: 'archived',
  },
]

export const demoMemberships: GroupMembership[] = [
  { membershipId: 'membership-001', groupId: 'group-alpha', userId: 'user-001', role: 'owner', joinedAt: '2026-01-10T09:00:00.000Z', status: 'active' },
  { membershipId: 'membership-002', groupId: 'group-alpha', userId: 'user-002', role: 'admin', joinedAt: '2026-01-10T09:05:00.000Z', status: 'active' },
  { membershipId: 'membership-003', groupId: 'group-alpha', userId: 'user-003', role: 'admin', joinedAt: '2026-01-10T09:06:00.000Z', status: 'active' },
  { membershipId: 'membership-004', groupId: 'group-alpha', userId: 'user-004', role: 'moderator', joinedAt: '2026-01-10T09:07:00.000Z', status: 'active' },
  { membershipId: 'membership-005', groupId: 'group-alpha', userId: 'user-005', role: 'member', joinedAt: '2026-01-10T09:08:00.000Z', status: 'active' },
  { membershipId: 'membership-006', groupId: 'group-alpha', userId: 'user-006', role: 'viewer', joinedAt: '2026-01-10T09:09:00.000Z', status: 'active' },
  { membershipId: 'membership-007', groupId: 'group-archive', userId: 'user-007', role: 'owner', joinedAt: '2026-01-11T09:00:00.000Z', status: 'active' },
  { membershipId: 'membership-008', groupId: 'group-archive', userId: 'user-005', role: 'viewer', joinedAt: '2026-01-11T09:10:00.000Z', status: 'active' },
]

export const demoSessions: DemoSession[] = [
  {
    sessionId: 'session-demo-active',
    groupId: 'group-alpha',
    startedAt: '2026-01-15T10:00:00.000Z',
    mode: 'demo',
    status: 'active',
    createdBy: 'user-005',
    metadata: { source: 'local-fixture' },
  },
  {
    sessionId: 'session-test-closed',
    groupId: 'group-alpha',
    startedAt: '2026-01-15T08:00:00.000Z',
    endedAt: '2026-01-15T08:30:00.000Z',
    mode: 'test',
    status: 'closed',
    createdBy: 'user-004',
    metadata: { source: 'local-fixture' },
  },
  {
    sessionId: 'session-observe-blocked',
    groupId: 'group-alpha',
    startedAt: '2026-01-15T07:00:00.000Z',
    endedAt: '2026-01-15T07:15:00.000Z',
    mode: 'observe',
    status: 'blocked',
    createdBy: 'user-004',
    metadata: { source: 'local-fixture' },
    blockReason: 'Fixture bloquée pour vérifier la traçabilité.',
  },
]
