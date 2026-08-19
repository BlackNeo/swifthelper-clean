// Tableau des 30 paires choisies (v1.0.0 — Phase 13).
// Présentation pure : liste complète, classée par momentum (rang 1 à 30).
import type { Top30Pair } from '../lib/top30-pairs'

export function Top30PairsTable({ pairs }: { pairs: readonly Top30Pair[] }) {
  return (
    <div className="top30-table-wrap">
      <table className="stats-table top30-table">
        <thead>
          <tr>
            <th scope="col">Rang</th>
            <th scope="col">Paire</th>
            <th scope="col">Nom</th>
            <th scope="col">Momentum</th>
            <th scope="col">Volume</th>
            <th scope="col">Prix de référence (USD)</th>
          </tr>
        </thead>
        <tbody>
          {pairs.map((pair) => (
            <tr key={pair.symbol}>
              <td>{pair.rank}</td>
              <td>
                <strong>{pair.symbol}</strong>
              </td>
              <td>{pair.name}</td>
              <td>{pair.momentum}</td>
              <td>{pair.volumeClass}</td>
              <td>{pair.referencePrice}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
