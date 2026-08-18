import { getPrivateApiConfig, getPrivateApiStatus } from '../lib/api-private'
import { useAuth } from '../hooks/useAuth'
import { RoleGuard } from './RoleGuard'

export function PrivateApiPanel() {
  const { session } = useAuth()
  const configs = session ? getPrivateApiConfig(session.role) : []
  const status = getPrivateApiStatus()

  return (
    <RoleGuard minimum="god_mode">
      <div className="strategy-core">
        <span className="label">API privées · {status}</span>
        <h3>Configuration (God Mode uniquement)</h3>
        <div className="gonogo-list" aria-label="Configuration des API privées">
          {configs.map((config) => (
            <div className="gonogo-row" key={config.provider}>
              <div>
                <strong>{config.provider}</strong>
                <small>clés : {config.keyEnvVars.join(' · ')}</small>
              </div>
              <span>{config.status}</span>
            </div>
          ))}
        </div>
        <p className="dashboard-note">
          Exécution désactivée : executionAllowed false, kill-switch et Risk/veto souverains. Clés en variables d'environnement, jamais en clair.
        </p>
      </div>
    </RoleGuard>
  )
}
