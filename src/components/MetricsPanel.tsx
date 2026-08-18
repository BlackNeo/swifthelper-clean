import { getMetricsForRole } from '../lib/metrics'
import { useAuth } from '../hooks/useAuth'

export function MetricsPanel() {
  const { session } = useAuth()
  const visible = session ? getMetricsForRole(session.role) : []

  if (visible.length === 0) {
    return <p className="metrics-empty">Aucune métrique visible pour ce rôle.</p>
  }

  return (
    <div className="metrics-grid" aria-label="Métriques du dashboard">
      {visible.map((metric) => (
        <article className="metrics-metric" key={metric.id}>
          <span className="label">{metric.label}</span>
          <strong className={metric.masked ? 'masked' : ''}>{metric.value}</strong>
          {metric.masked && <small>valeur masquée (rôle insuffisant)</small>}
        </article>
      ))}
    </div>
  )
}
