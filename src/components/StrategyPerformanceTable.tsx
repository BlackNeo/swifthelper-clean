import type { StrategyStat } from '../lib/stats'

export function StrategyPerformanceTable({ byStrategy }: { byStrategy: readonly StrategyStat[] }) {
  return (
    <section className="dashboard" aria-label="Performance par stratégie">
      <div className="section-heading">
        <div>
          <span className="label">Performance par stratégie</span>
          <h2>Contribution par stratégie</h2>
        </div>
        <span className="observe-state">{byStrategy.length} stratégie(s)</span>
      </div>
      {byStrategy.length === 0 ? (
        <p className="metrics-empty">
          La performance par stratégie est réservée à God Mode (détail complet).
        </p>
      ) : (
        <div className="stats-table-wrap">
          <table className="stats-table">
            <thead>
              <tr>
                <th>Stratégie</th>
                <th>PnL</th>
                <th>Trades</th>
                <th>Win rate</th>
              </tr>
            </thead>
            <tbody>
              {byStrategy.map((row) => (
                <tr key={row.strategy}>
                  <td>{row.strategy}</td>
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
