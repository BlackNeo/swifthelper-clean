import type { RealtimeSnapshot } from '../lib/realtime'
import { strategiesForAsset } from '../lib/realtime'

export function StrategiesPanel({ snapshot }: { snapshot: RealtimeSnapshot }) {
  if (snapshot.strategiesByAsset.length === 0) {
    return (
      <section className="dashboard" aria-label="Stratégies par actif">
        <div className="section-heading">
          <div>
            <span className="label">Stratégies par actif</span>
            <h2>Stratégies appliquées</h2>
          </div>
          <span className="observe-state">masqué</span>
        </div>
        <p className="dashboard-note">
          La vue des stratégies par actif est réservée aux rôles Pro et supérieurs. Votre rôle
          ne permet pas d'afficher la sélection de paires.
        </p>
      </section>
    )
  }

  const assets = [...new Set(snapshot.strategiesByAsset.map((entry) => entry.asset))]

  return (
    <section className="dashboard" aria-label="Stratégies par actif">
      <div className="section-heading">
        <div>
          <span className="label">Stratégies par actif</span>
          <h2>Stratégies appliquées</h2>
        </div>
        <span className="observe-state">{assets.length} actif(s) · 2 stratégies chacun</span>
      </div>
      <div className="asset-grid" aria-label="Stratégies et KPI par actif">
        {assets.map((asset) => {
          const strategies = snapshot.strategiesByAsset.filter((entry) => entry.asset === asset)
          return (
            <article className="asset-card" key={asset}>
              <span className="label">{asset}</span>
              <div className="kpi-list">
                {strategies.map((entry) => (
                  <span className="kpi-chip" key={entry.strategy}>
                    {entry.strategy}
                  </span>
                ))}
              </div>
              <div className="kpi-list">
                {strategiesForAsset(asset).map((entry) => (
                  <span className="kpi-chip muted" key={`${entry.strategy}-kpi`}>
                    risque {entry.kpi.riskPerTradePct}% · lookback {entry.kpi.lookbackBars}
                  </span>
                ))}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
