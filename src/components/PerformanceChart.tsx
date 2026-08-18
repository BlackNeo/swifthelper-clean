import type { AssetStat } from '../lib/stats'

// Mini-graphique en barres, sans dépendance ni réseau : hauteurs relatives
// calculées côté client à partir des valeurs du rapport.
export function PerformanceChart({ byAsset }: { byAsset: readonly AssetStat[] }) {
  if (byAsset.length === 0) {
    return <p className="metrics-empty">Aucune donnée par actif pour votre rôle.</p>
  }

  const max = Math.max(...byAsset.map((row) => Math.abs(row.pnl)), 0.0001)

  return (
    <div className="chart" aria-label="Performance par actif (barres relatives)">
      {byAsset.map((row) => {
        const width = Math.max(4, (Math.abs(row.pnl) / max) * 100)
        const positive = row.pnl >= 0
        return (
          <div className="chart-row" key={row.asset}>
            <span className="chart-label">{row.asset}</span>
            <div className="chart-track">
              <div
                className={`chart-bar ${positive ? 'positive' : 'negative'}`}
                style={{ width: `${width}%` }}
              />
            </div>
            <span className={`chart-value ${positive ? 'positive' : 'negative'}`}>
              {positive ? '+' : ''}
              {row.pnl.toFixed(2)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
