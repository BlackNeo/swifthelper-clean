import type { DemoSnapshot } from '../lib/demo'

export function DemoStrategiesPanel({ snapshot }: { snapshot: DemoSnapshot }) {
  const assets = [...new Set(snapshot.strategies.map((entry) => entry.asset))]

  return (
    <section className="dashboard" aria-label="Stratégies par actif (démo)">
      <div className="section-heading">
        <div>
          <span className="label">Stratégies par actif</span>
          <h2>Stratégies appliquées</h2>
        </div>
        <span className="observe-state">{assets.length} actif(s) · 2 stratégies chacun</span>
      </div>
      <div className="asset-grid" aria-label="Stratégies et KPI (démo)">
        {assets.map((asset) => {
          const strategies = snapshot.strategies.filter((entry) => entry.asset === asset)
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
                {strategies.map((entry) => (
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
