// Carte d'une paire des 30 paires choisies (v1.0.0 — Phase 13).
// Présentation pure : reçoit une paire déjà marquée synthétique.
import type { Top30Pair } from '../lib/top30-pairs'

export function Top30PairCard({ pair }: { pair: Top30Pair }) {
  return (
    <article className="top30-card" aria-label={`Paire ${pair.symbol}`}>
      <div className="top30-card-heading">
        <span className="label">#{pair.rank}</span>
        <strong>{pair.symbol}</strong>
      </div>
      <p>{pair.name}</p>
      <div className="top30-card-meta">
        <span>momentum {pair.momentum}</span>
        <span>volume {pair.volumeClass}</span>
      </div>
      <div className="top30-card-price">
        <small>prix de référence (synthétique)</small>
        <strong>{pair.referencePrice} USD</strong>
      </div>
    </article>
  )
}
