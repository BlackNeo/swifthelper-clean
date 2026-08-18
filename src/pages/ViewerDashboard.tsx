import { MetricsPanel } from '../components/MetricsPanel'
import { PublicConstantsPanel } from '../components/PublicConstantsPanel'

export default function ViewerDashboard() {
  return (
    <section className="dashboard" aria-label="Dashboard Viewer">
      <div className="section-heading">
        <div>
          <span className="label">Viewer</span>
          <h2>Performance globale</h2>
        </div>
        <span className="observe-state">accès minimal</span>
      </div>
      <p className="dashboard-note">
        Vue minimale : performance globale uniquement, valeur masquée. Aucune donnée interne exposée.
      </p>
      <MetricsPanel />
      <PublicConstantsPanel />
    </section>
  )
}
