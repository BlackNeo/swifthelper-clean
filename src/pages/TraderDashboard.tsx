import { ActiveOrdersPanel } from '../components/ActiveOrdersPanel'
import { MetricsPanel } from '../components/MetricsPanel'
import { LiveConstantsPanel } from '../components/LiveConstantsPanel'

export default function TraderDashboard() {
  return (
    <section className="dashboard" aria-label="Dashboard Trader">
      <div className="section-heading">
        <div>
          <span className="label">Trader</span>
          <h2>Suivi des métriques</h2>
        </div>
        <span className="observe-state">accès limité</span>
      </div>
      <p className="dashboard-note">
        Métriques très limitées, valeurs masquées. Aucun accès au go/no-go ni au cœur de stratégie.
      </p>
      <MetricsPanel />
      <LiveConstantsPanel />
      <ActiveOrdersPanel />
      <p className="dashboard-note">
        Aucune capacité d'ordre, de broker ou d'exécution n'est disponible pour ce rôle.
      </p>
    </section>
  )
}
