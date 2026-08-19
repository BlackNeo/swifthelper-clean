import { MetricsPanel } from '../components/MetricsPanel'
import { RoleGuard } from '../components/RoleGuard'
import { ActiveOrdersPanel } from '../components/ActiveOrdersPanel'
import { LiveConstantsPanel } from '../components/LiveConstantsPanel'
import { PrivateApiPanel } from '../components/PrivateApiPanel'
import { calibrationSuggestions } from '../lib/calibration'

export default function GodModeDashboard() {
  return (
    <section className="dashboard" aria-label="Dashboard God Mode">
      <div className="section-heading">
        <div>
          <span className="label">God Mode</span>
          <h2>Tableau de bord complet</h2>
        </div>
        <span className="observe-state">accès complet</span>
      </div>
      <p className="dashboard-note">
        Métriques exactes et documentation du cœur de stratégie. Aucune exécution : le moteur reste en lecture seule.
      </p>
      <MetricsPanel />
      <RoleGuard minimum="god_mode">
        <div className="strategy-core">
          <span className="label">Cœur de stratégie</span>
          <h3>Documentation du moteur (God Mode uniquement)</h3>
          <ul>
            <li>
              <strong>Sentinel</strong> : analyse de marché (régime, direction, opportunité) — <code>executionAllowed: false</code>.
            </li>
            <li>
              <strong>Selector</strong> : classement et décisions, veto et kill-switch souverains.
            </li>
            <li>
              <strong>Risk</strong> : veto, sizing, coûts, guardrails, emergency brake.
            </li>
            <li>
              <strong>Paper</strong> : simulation de remplissage et de sortie, identifiants déterministes (FNV-1a).
            </li>
            <li>
              <strong>ML</strong> : mode <code>shadow</code>/<code>disabled</code> uniquement, non décisionnel.
            </li>
          </ul>
          <p className="read-only-note">
            Aucune exécution, aucun ordre, aucun broker, aucun réseau, aucun live. Les garde-fous restent souverains.
          </p>
        </div>
      </RoleGuard>
      <LiveConstantsPanel />
      <ActiveOrdersPanel />
      <PrivateApiPanel />
      <div className="strategy-core">
        <span className="label">Calibrage machine</span>
        <h3>Suggestions (God Mode)</h3>
        <div className="gonogo-list" aria-label="Suggestions de calibrage">
          {calibrationSuggestions.map((suggestion) => (
            <div className="gonogo-row" key={suggestion.id}>
              <div>
                <strong>{suggestion.label}</strong>
                <small>{suggestion.rationale}</small>
              </div>
              <span>{suggestion.recommended}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
