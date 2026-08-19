// Tableau de l'ensemble des paires stratégies/crypto (v1.0.0 — Phase 13).
// Présentation pure : 16 lignes (8 actifs × 2 stratégies) avec KPI.
import type { StrategyCryptoPair } from '../lib/strategy-crypto-pairs'

export function StrategyCryptoPairsTable({ pairs }: { pairs: readonly StrategyCryptoPair[] }) {
  return (
    <div className="top30-table-wrap">
      <table className="stats-table scp-table">
        <thead>
          <tr>
            <th scope="col">Actif</th>
            <th scope="col">Stratégie</th>
            <th scope="col">Risque / trade</th>
            <th scope="col">Lookback</th>
            <th scope="col">Trades parallèles</th>
          </tr>
        </thead>
        <tbody>
          {pairs.map((pair) => (
            <tr key={`${pair.asset}-${pair.strategy}`}>
              <td>
                <strong>{pair.asset}</strong>
              </td>
              <td>{pair.strategy}</td>
              <td>{pair.riskPerTradePct} %</td>
              <td>{pair.lookbackBars} barres</td>
              <td>{pair.maxParallelTrades}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
