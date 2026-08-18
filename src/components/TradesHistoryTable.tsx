import type { HistoryTrade } from '../lib/stats'

const statusLabels: Record<HistoryTrade['status'], string> = {
  open: 'Ouvert',
  closed: 'Fermé',
  pending: 'En attente',
}

export function TradesHistoryTable({ history }: { history: readonly HistoryTrade[] }) {
  return (
    <section className="dashboard" aria-label="Trades historiques">
      <div className="section-heading">
        <div>
          <span className="label">Trades historiques</span>
          <h2>Derniers trades</h2>
        </div>
        <span className="observe-state">{history.length} affiché(s)</span>
      </div>
      {history.length === 0 ? (
        <p className="metrics-empty">
          L'historique des trades est réservé aux rôles Pro et supérieurs. En v1.0.0, aucun
          trade réel n'existe : l'historique reste vide.
        </p>
      ) : (
        <div className="stats-table-wrap">
          <table className="stats-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Actif</th>
                <th>Stratégie</th>
                <th>Direction</th>
                <th>PnL</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {history.map((trade) => (
                <tr key={trade.id}>
                  <td>{trade.id}</td>
                  <td>{trade.asset}</td>
                  <td>{trade.strategy}</td>
                  <td>{trade.side}</td>
                  <td className={trade.pnl >= 0 ? 'positive' : 'negative'}>
                    {trade.pnl >= 0 ? '+' : ''}
                    {trade.pnl.toFixed(2)}
                  </td>
                  <td>
                    <span className={`badge trade-status ${trade.status}`}>
                      {statusLabels[trade.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
