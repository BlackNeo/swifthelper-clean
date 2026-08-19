import type { DemoTrade, DemoSnapshot } from '../lib/demo'

const statusLabels: Record<DemoTrade['status'], string> = {
  open: 'Ouvert',
  closed: 'Fermé',
  pending: 'En attente',
}

export function DemoTradesPanel({ snapshot }: { snapshot: DemoSnapshot }) {
  return (
    <section className="dashboard" aria-label="Trades en cours (démo)">
      <div className="section-heading">
        <div>
          <span className="label">Trades en cours</span>
          <h2>Positions de la machine</h2>
        </div>
        <span className="observe-state">
          {snapshot.trades.length} / {snapshot.maxParallelTrades} max
        </span>
      </div>
      <p className="dashboard-note">
        La machine peut lancer jusqu'à {snapshot.maxParallelTrades} trades en parallèle.
        Données de démonstration : aucun ordre réel.
      </p>
      <div className="trade-list" aria-label="Trades affichés (démo)">
        {snapshot.trades.map((trade) => (
          <article className="trade-row" key={trade.id}>
            <div>
              <strong>{trade.asset}</strong>
              <p>
                {trade.strategy} · {trade.pnl === 0 ? '—' : `PnL ${trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(1)}`}
              </p>
            </div>
            <span className={`badge trade-status ${trade.status}`}>{statusLabels[trade.status]}</span>
          </article>
        ))}
      </div>
    </section>
  )
}
