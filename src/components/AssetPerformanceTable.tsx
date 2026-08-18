import type { AssetStat } from '../lib/stats'

export function AssetPerformanceTable({ byAsset }: { byAsset: readonly AssetStat[] }) {
  return (
    <section className="dashboard" aria-label="Performance par actif">
      <div className="section-heading">
        <div>
          <span className="label">Performance par actif</span>
          <h2>Contribution par actif</h2>
        </div>
        <span className="observe-state">{byAsset.length} actif(s)</span>
      </div>
      {byAsset.length === 0 ? (
        <p className="metrics-empty">
          La performance par actif est réservée aux rôles Pro et supérieurs.
        </p>
      ) : (
        <div className="stats-table-wrap">
          <table className="stats-table">
            <thead>
              <tr>
                <th>Actif</th>
                <th>PnL</th>
                <th>Trades</th>
                <th>Win rate</th>
              </tr>
            </thead>
            <tbody>
              {byAsset.map((row) => (
                <tr key={row.asset}>
                  <td>{row.asset}</td>
                  <td className={row.pnl >= 0 ? 'positive' : 'negative'}>
                    {row.pnl >= 0 ? '+' : ''}
                    {row.pnl.toFixed(2)}
                  </td>
                  <td>{row.tradesCount}</td>
                  <td>{row.winRatePct === null ? '—' : `${row.winRatePct.toFixed(1)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
