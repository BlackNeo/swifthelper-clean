export const sessionModes = ['demo', 'test', 'observe'] as const
export type SessionMode = (typeof sessionModes)[number]

export const sessionStatuses = ['active', 'closed', 'blocked'] as const
export type SessionStatus = (typeof sessionStatuses)[number]

export type DemoSession = {
  sessionId: string
  groupId?: string
  startedAt: string
  endedAt?: string
  mode: SessionMode
  status: SessionStatus
  createdBy: string
  metadata: Record<string, string>
  blockReason?: string
}

type SessionActionResult = {
  session: DemoSession
  changed: boolean
  error?: string
}

export function closeSession(session: DemoSession, endedAt: string): SessionActionResult {
  if (session.status !== 'active') {
    return { session, changed: false, error: 'Only an active session can be closed.' }
  }

  return {
    changed: true,
    session: { ...session, status: 'closed', endedAt },
  }
}

export function blockSession(
  session: DemoSession,
  reason: string,
  endedAt: string,
): SessionActionResult {
  if (session.status !== 'active') {
    return { session, changed: false, error: 'Only an active session can be blocked.' }
  }

  const blockReason = reason.trim()
  if (!blockReason) {
    return { session, changed: false, error: 'A blocking reason is required.' }
  }

  return {
    changed: true,
    session: { ...session, status: 'blocked', endedAt, blockReason },
  }
}
