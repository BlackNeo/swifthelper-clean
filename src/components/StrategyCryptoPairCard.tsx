// Carte d'une paire stratégies/crypto (v1.0.0 — Phase 13).
// Présentation pure : actif × stratégie avec ses KPI, marquée synthétique.
import type { StrategyCryptoPair } from '../lib/strategy-crypto-pairs'

export function StrategyCryptoPairCard({ pair }: { pair: StrategyCryptoPair }) {
  return (
    <article className="scp-card" aria-label={`Paire ${pair.asset} × ${pair.strategy}`}>
      <div className="scp-card-heading">
        <span className="label">{pair.asset}</span>
        <strong>{pair.strategy}</strong>
      </div>
      <div className="scp-card-meta">
        <span>risque {pair.riskPerTradePct} % / trade</span>
        <span>lookback {pair.lookbackBars} barres</span>
        <span>max {pair.maxParallelTrades} trade(s)</span>
      </div>
    </article>
  )
}
