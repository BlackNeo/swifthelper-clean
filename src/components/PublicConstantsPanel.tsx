import { getPublicApiStatus, getPublicConstantsForRole } from '../lib/api-public'
import { useAuth } from '../hooks/useAuth'

export function PublicConstantsPanel() {
  const { session } = useAuth()
  const status = getPublicApiStatus()
  const constants = session ? getPublicConstantsForRole(session.role) : []

  return (
    <div className="strategy-core">
      <span className="label">API publiques · {status}</span>
      <h3>Constantes de marché</h3>
      {constants.length === 0 ? (
        <p className="metrics-empty">Aucune constante visible pour ce rôle.</p>
      ) : (
        <div className="metrics-grid" aria-label="Constantes de marché">
          {constants.map((constant) => (
            <article className="metrics-metric" key={constant.id}>
              <span className="label">{constant.label}</span>
              <strong>{constant.value}</strong>
              <small>{constant.provider} · {constant.unit}</small>
            </article>
          ))}
        </div>
      )}
      <p className="dashboard-note">
        Aucun appel réseau : fournisseurs désactivés, valeurs synthétiques locales.
      </p>
    </div>
  )
}
