// Carte « Volume » des constantes live (v1.0.0 — Phase 12).
// Composant de présentation pur : reçoit la constante déjà filtrée par rôle.
import type { LiveDisplayConstant, LiveDisplayStatus } from './LiveConstantsPanel'

const STATUS_LABELS: Record<LiveDisplayStatus, string> = {
  ok: 'en direct',
  error: 'erreur',
  skip: 'non configuré',
  loading: 'chargement',
  demo: 'démo',
}

export function LiveVolume({ constant }: { constant: LiveDisplayConstant }) {
  return (
    <article className={`live-card live-${constant.status}`}>
      <span className="label">{constant.label}</span>
      <strong className="live-value">{constant.value}</strong>
      <div className="live-card-meta">
        <small>
          {constant.provider} · {constant.unit}
        </small>
        <span className={`live-status live-status-${constant.status}`}>{STATUS_LABELS[constant.status]}</span>
      </div>
    </article>
  )
}
