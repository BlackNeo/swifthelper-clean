import { requireRole, type UserRole } from '../lib/users'
import { useAuth } from './useAuth'

export function useRole() {
  const { session } = useAuth()
  const role = session?.role ?? null

  return {
    role,
    hasRole: (minimum: UserRole) => (role ? requireRole(role, minimum) : false),
  }
}
