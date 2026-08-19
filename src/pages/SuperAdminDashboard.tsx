import { ActiveOrdersPanel } from '../components/ActiveOrdersPanel'
import { MetricsPanel } from '../components/MetricsPanel'
import { LiveConstantsPanel } from '../components/LiveConstantsPanel'
import { userRoles, users } from '../lib/users'

export default function SuperAdminDashboard() {
  return (
    <section className="dashboard" aria-label="Dashboard Super-Admin">
      <div className="section-heading">
        <div>
          <span className="label">Super-Admin</span>
          <h2>Administration des utilisateurs</h2>
        </div>
        <span className="observe-state">rôle technique</span>
      </div>
      <p className="dashboard-note">
        Administration des utilisateurs et des rôles. Pas d'accès au cœur de stratégie, pas d'ordres
        sur les comptes clients.
      </p>
      <MetricsPanel />
      <LiveConstantsPanel />
      <ActiveOrdersPanel />
      <div className="gonogo-list" aria-label="Utilisateurs">
        {users.map((user) => (
          <div className="gonogo-row" key={user.identifier}>
            <div>
              <strong>{user.identifier}</strong>
              <small>{user.label}</small>
            </div>
            <span>{user.role}</span>
          </div>
        ))}
      </div>
      <div className="strategy-core">
        <span className="label">Rôles disponibles</span>
        <h3>Gestion des rôles et réinitialisation de PIN</h3>
        <p className="dashboard-note">
          {userRoles.join(' · ')} — modification de rôle et réinitialisation de PIN en lecture seule
          dans cette version (backend requis, hors périmètre).
        </p>
      </div>
    </section>
  )
}
