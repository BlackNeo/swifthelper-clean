export const permissions = [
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
] as const

export type Permission = (typeof permissions)[number]
