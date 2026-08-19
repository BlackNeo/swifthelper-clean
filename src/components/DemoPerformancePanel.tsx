import type { DemoPerformance } from '../lib/demo'

export function DemoPerformancePanel({ performance }: { performance: DemoPerformance }) {
  return (
    <section className="dashboard" aria-label="Performance (démo)">
      <div className="section-heading">
        <div>
          <span className="label">Performance</span>
          <h2>Performance de la machine</h2>
        </div>
        <span className="observe-state">synthétique</span>
      </div>
      <div className="metrics-grid" aria-label="Indicateurs de performance (démo)">
        <article className="metrics-metric">
          <span className="label">PnL</span>
          <strong>{performance.pnl >= 0 ? '+' : ''}{performance.pnl.toFixed(2)}</strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Drawdown</span>
          <strong>{performance.drawdownPct.toFixed(1)}%</strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Win rate</span>
          <strong>{performance.winRatePct.toFixed(1)}%</strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Trades comptés</span>
          <strong>{performance.tradesCount}</strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Fermés par SL</span>
          <strong>{performance.closedBySl}</strong>
          <small>stop-loss atteint</small>
        </article>
        <article className="metrics-metric">
          <span className="label">Fermés par TP</span>
          <strong>{performance.closedByTp}</strong>
          <small>take-profit atteint</small>
        </article>
      </div>
      <p className="read-only-note">
        Données de démonstration (source : DEMO-ALPHA/SYN). Aucune valeur affichée ne
        représente un solde ou un résultat réel.
      </p>
    </section>
  )
}
