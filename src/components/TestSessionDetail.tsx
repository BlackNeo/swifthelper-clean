import type { TestSession } from '../lib/test-sessions'

export function TestSessionDetail({ session }: { session: TestSession }) {
  const metrics = session.metrics

  return (
    <section className="dashboard" aria-label="Détail de la session">
      <div className="section-heading">
        <div>
          <span className="label">Détail</span>
          <h2>{session.id}</h2>
        </div>
        <span className="observe-state">{session.status}</span>
      </div>

      <div className="test-session-facts">
        <div>
          <span className="label">Mode</span>
          <strong>{session.mode}</strong>
          <p>Full-control simulé : le moteur « passerait » lui-même ses ordres.</p>
        </div>
        <div>
          <span className="label">Sources de données</span>
          <strong>{session.dataSources.join(' · ')}</strong>
          <p>Statut : {session.apiStatus} (contrat — aucune lecture distante en v1.0.0).</p>
        </div>
        <div>
          <span className="label">Trades parallèles</span>
          <strong>{session.maxParallelTrades} max</strong>
          <p>Paper-trading uniquement : {session.paperTradingOnly ? 'aucun ordre réel' : '—'}.</p>
        </div>
      </div>

      <div className="strategy-core">
        <span className="label">Garde-fous de la session</span>
        <div className="gonogo-list" aria-label="Invariants de la session">
          <div className="gonogo-row">
            <strong>executionAllowed</strong>
            <span>{session.executionAllowed ? 'true' : 'false'}</span>
          </div>
          <div className="gonogo-row">
            <strong>killSwitchActive</strong>
            <span>{session.killSwitchActive ? 'true' : 'false'}</span>
          </div>
          <div className="gonogo-row">
            <strong>riskVetoSovereign</strong>
            <span>{session.riskVetoSovereign ? 'true' : 'false'}</span>
          </div>
          <div className="gonogo-row">
            <strong>privateNetwork</strong>
            <span>{session.privateNetwork ? 'true' : 'false'}</span>
          </div>
        </div>
      </div>

      <div className="metrics-grid" aria-label="Métriques de surveillance">
        <article className="metrics-metric">
          <span className="label">PnL</span>
          <strong>{metrics.pnl.toFixed(2)}</strong>
          {metrics.synthetic && <small>fixture synthétique</small>}
        </article>
        <article className="metrics-metric">
          <span className="label">Drawdown</span>
          <strong>{metrics.drawdownPct.toFixed(1)}%</strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Win rate</span>
          <strong>{metrics.winRatePct === null ? '—' : `${metrics.winRatePct.toFixed(1)}%`}</strong>
        </article>
        <article className="metrics-metric">
          <span className="label">Trades</span>
          <strong>{metrics.tradesCount}</strong>
        </article>
      </div>

      <p className="dashboard-note">{session.note}</p>
    </section>
  )
}
