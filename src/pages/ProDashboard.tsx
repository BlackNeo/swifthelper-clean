import { ActiveOrdersPanel } from '../components/ActiveOrdersPanel'
import { MetricsPanel } from '../components/MetricsPanel'
import { LiveConstantsPanel } from '../components/LiveConstantsPanel'
import { MACHINE_MAX_ORDERS, MACHINE_SELECTED_PAIRS, machinePairs } from '../lib/machine'

export default function ProDashboard() {
  return (
    <section className="dashboard" aria-label="Dashboard Pro">
      <div className="section-heading">
        <div>
          <span className="label">Pro</span>
          <h2>Sélection et go/no-go</h2>
        </div>
        <span className="observe-state">conseil · l'utilisateur décide</span>
      </div>
      <p className="dashboard-note">
        Sélection de {MACHINE_SELECTED_PAIRS} paires, go/no-go à titre de conseil et cooldown/freeze
        automatique. Aucune exécution : aucun ordre n'est passé.
      </p>
      <MetricsPanel />
      <LiveConstantsPanel />
      <ActiveOrdersPanel />
      <div className="gonogo-list" aria-label="Paires sélectionnées">
        {machinePairs.map((pair) => (
          <div className="gonogo-row" key={pair}>
            <strong>{pair}</strong>
            <span>sélectionnée</span>
          </div>
        ))}
      </div>
      <div className="strategy-core">
        <span className="label">Garde-fous de session</span>
        <h3>Go/No-Go et cooldown</h3>
        <p className="dashboard-note">
          Ordres max simultanés : {MACHINE_MAX_ORDERS}. Cooldown/freeze automatique en cas de perte
          importante ou de perte de signal.
        </p>
        <p className="dashboard-note">
          Le go/no-go reste un conseil : la décision finale revient toujours à l'utilisateur.
        </p>
      </div>
    </section>
  )
}
