import type { RealtimePerformance } from '../lib/realtime'

function formatPnl(pnl: number, masked: boolean): string {
  if (masked) return '—'
  const sign = pnl > 0 ? '+' : ''
  return `${sign}${pnl.toFixed(2)}`
}

export function PerformancePanel({
  performance,
  closedBySl = 0,
  closedByTp = 0,
}: {
  performance: RealtimePerformance
  // Trades fermés automatiquement par le Risk Engine (SL/TP). En v1.0.0, aucun
  // trade réel : le contrat affiche 0 ; la démo peut fournir des fixtures.
  closedBySl?: number
  closedByTp?: number
}) {
  return (
    <section className="dashboard" aria-label="Performance">
      <div className="section-heading">
        <div>
          <span className="label">Performance</span>
          <h2>Performance de la machine</h2>
        </div>
        <span className="observe-state">{performance.synthetic ? 'synthétique' : 'contrat'}</span>
      </div>
      <div className="metrics-grid" aria-label="Indicateurs de performance">
        <article className="metrics-metric">
          <span className="label">PnL</span>
          <strong className={performance.masked ? 'masked' : ''}>
            {formatPnl(performance.pnl, performance.masked)}
          </strong>
          {performance.masked && <small>valeur masquée (rôle insuffisant)</small>}
        </article>
        <article className="metrics-metric">
          <span className="label">Drawdown</span>
          <strong className={performance.masked ? 'masked' : ''}>
            {performance.masked ? '—' : `${performance.drawdownPct.toFixed(1)}%`}
          </strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Win rate</span>
          <strong className={performance.masked ? 'masked' : ''}>
            {performance.masked || performance.winRatePct === null
              ? '—'
              : `${performance.winRatePct.toFixed(1)}%`}
          </strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Trades comptés</span>
          <strong className={performance.masked ? 'masked' : ''}>
            {performance.masked ? '—' : performance.tradesCount}
          </strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Fermés par SL</span>
          <strong className={performance.masked ? 'masked' : ''}>
            {performance.masked ? '—' : closedBySl}
          </strong>
          <small>stop-loss atteint (perte plafonnée)</small>
        </article>
        <article className="metrics-metric">
          <span className="label">Fermés par TP</span>
          <strong className={performance.masked ? 'masked' : ''}>
            {performance.masked ? '—' : closedByTp}
          </strong>
          <small>take-profit atteint (gain plafonné)</small>
        </article>
      </div>
      {performance.synthetic && (
        <p className="read-only-note">
          Données de démonstration (source : DEMO-ALPHA/SYN). Aucune valeur affichée ne
          représente un solde ou un résultat réel.
        </p>
      )}
    </section>
  )
}
