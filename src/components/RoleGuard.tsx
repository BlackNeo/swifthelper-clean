import type { ReactNode } from 'react'
import { requireRole, type UserRole } from '../lib/users'
import { useAuth } from '../hooks/useAuth'

type RoleGuardProps = {
  minimum: UserRole
  children: ReactNode
  fallback?: ReactNode
}

export function RoleGuard({ minimum, children, fallback = null }: RoleGuardProps) {
  const { session } = useAuth()
  if (!session || !requireRole(session.role, minimum)) {
    return <>{fallback}</>
  }
  return <>{children}</>
}
