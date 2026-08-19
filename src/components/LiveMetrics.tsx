// Carte « Métriques de marché » des constantes live (v1.0.0 — Phase 12) :
// capitalisation, RSI et SMA, filtrées par rôle en amont. Présentation pure.
import type { LiveDisplayConstant, LiveDisplayStatus } from './LiveConstantsPanel'

const STATUS_LABELS: Record<LiveDisplayStatus, string> = {
  ok: 'en direct',
  error: 'erreur',
  skip: 'non configuré',
  loading: 'chargement',
  demo: 'démo',
}

export function LiveMetrics({ constants }: { constants: readonly LiveDisplayConstant[] }) {
  return (
    <article className="live-card live-card-metrics">
      <span className="label">Métriques de marché</span>
      <div className="live-metrics-grid">
        {constants.map((constant) => (
          <div key={constant.id} className={`live-metric live-${constant.status}`}>
            <span className="label">{constant.label}</span>
            <strong className="live-value">{constant.value}</strong>
            <div className="live-card-meta">
              <small>
                {constant.provider} · {constant.unit}
              </small>
              <span className={`live-status live-status-${constant.status}`}>
                {STATUS_LABELS[constant.status]}
              </span>
            </div>
          </div>
        ))}
      </div>
    </article>
  )
}
