import { AppLink } from './AppLink'
import { realtimeAccessLevel } from '../lib/realtime'
import type { UserRole } from '../lib/users'

// Menu « Statistiques » du shell de navigation : chaque section est un lien
// vers la page /dashboard/stats, filtré selon le niveau d'accès du rôle.
export function StatsMenu({ role, sub }: { role: UserRole; sub: string }) {
  const level = realtimeAccessLevel(role)
  const active = sub === '/stats'

  const sections: { label: string; visible: boolean }[] = [
    { label: 'Performance globale', visible: true },
    { label: 'Performance par actif', visible: level === 'partial' || level === 'full' },
    { label: 'Performance par stratégie', visible: level === 'full' },
    { label: 'Trades historiques', visible: level === 'partial' || level === 'full' },
    { label: 'Export CSV', visible: level === 'full' },
  ]

  return (
    <div className={`stats-menu ${active ? 'active' : ''}`}>
      <AppLink to="/dashboard/stats" className={active ? 'active' : ''}>
        Statistiques
      </AppLink>
      <div className="stats-menu-dropdown" aria-label="Sections de statistiques">
        {sections
          .filter((section) => section.visible)
          .map((section) => (
            <AppLink to="/dashboard/stats" key={section.label}>
              {section.label}
            </AppLink>
          ))}
        <span className="stats-menu-note">
          Vue filtrée · niveau {level}
        </span>
      </div>
    </div>
  )
}
