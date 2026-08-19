import { ActiveOrdersPanel } from '../components/ActiveOrdersPanel'
import { MetricsPanel } from '../components/MetricsPanel'
import { LiveConstantsPanel } from '../components/LiveConstantsPanel'

const goNoGoParams = [
  { label: 'Kill-switch', status: 'actif' },
  { label: 'Risk Engine', status: 'souverain' },
  { label: 'Veto', status: 'souverain' },
  { label: 'Go / No-Go', status: 'lecture seule' },
]

export default function AdminDashboard() {
  return (
    <section className="dashboard" aria-label="Dashboard Admin">
      <div className="section-heading">
        <div>
          <span className="label">Admin</span>
          <h2>Paramétrage et supervision</h2>
        </div>
        <span className="observe-state">accès partiel</span>
      </div>
      <p className="dashboard-note">
        Métriques partielles et paramètres de go/no-go en lecture seule. Le cœur de stratégie reste masqué.
      </p>
      <MetricsPanel />
      <div className="gonogo-list" aria-label="Paramètres de go/no-go">
        {goNoGoParams.map((param) => (
          <div className="gonogo-row" key={param.label}>
            <strong>{param.label}</strong>
            <span>{param.status}</span>
          </div>
        ))}
      </div>
      <LiveConstantsPanel />
      <ActiveOrdersPanel />
      <p className="dashboard-note">
        Aucune décision exécutoire : <code>executionAllowed</code> reste <code>false</code>.
      </p>
    </section>
  )
}
