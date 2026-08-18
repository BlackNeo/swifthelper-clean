import type { TestSession } from '../lib/test-sessions'

export function TestSessionControls({
  session,
  onStart,
  onPause,
  onResume,
  onStop,
  onEmergencyStop,
}: {
  session: TestSession | null
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onEmergencyStop: () => void
}) {
  if (!session) {
    return (
      <section className="dashboard" aria-label="Contrôles">
        <div className="section-heading">
          <div>
            <span className="label">Contrôles</span>
            <h2>Aucune session sélectionnée</h2>
          </div>
        </div>
        <p className="dashboard-note">
          Créez puis sélectionnez une session de test pour utiliser les contrôles.
        </p>
      </section>
    )
  }

  const status = session.status

  return (
    <section className="dashboard" aria-label="Contrôles de la session">
      <div className="section-heading">
        <div>
          <span className="label">Contrôles</span>
          <h2>Piloter la session</h2>
        </div>
        <span className="observe-state">God Mode</span>
      </div>
      <div className="mode-actions" aria-label="Actions de session">
        <button className="mode-button primary" type="button" disabled={status !== 'created'} onClick={onStart}>
          Démarrer
        </button>
        <button className="mode-button" type="button" disabled={status !== 'running'} onClick={onPause}>
          Pause
        </button>
        <button className="mode-button" type="button" disabled={status !== 'paused'} onClick={onResume}>
          Reprendre
        </button>
        <button className="mode-button" type="button" disabled={status === 'stopped' || status === 'emergency_stopped'} onClick={onStop}>
          Arrêter
        </button>
        <button
          className="mode-button danger"
          type="button"
          disabled={status === 'stopped' || status === 'emergency_stopped'}
          onClick={onEmergencyStop}
        >
          Arrêt d’urgence
        </button>
      </div>
      <p className="dashboard-note">
        Toutes les actions restent locales et simulées : aucun ordre réel, aucun
        réseau privé, aucun broker. L'arrêt d'urgence est terminal.
      </p>
    </section>
  )
}
