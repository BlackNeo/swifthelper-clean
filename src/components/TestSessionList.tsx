import type { TestSession, TestSessionStatus } from '../lib/test-sessions'

const statusLabels: Record<TestSessionStatus, string> = {
  created: 'Créée',
  running: 'En cours',
  paused: 'En pause',
  stopped: 'Arrêtée',
  emergency_stopped: 'Arrêt d’urgence',
}

export function TestSessionList({
  sessions,
  selectedId,
  onSelect,
}: {
  sessions: readonly TestSession[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  return (
    <section className="dashboard" aria-label="Sessions de test">
      <div className="section-heading">
        <div>
          <span className="label">Sessions de test</span>
          <h2>Grandeur nature (simulation)</h2>
        </div>
        <span className="observe-state">{sessions.length} session(s)</span>
      </div>
      {sessions.length === 0 ? (
        <p className="metrics-empty">
          Aucune session de test. Créez une session pour démarrer un essai en
          full-control simulé (vraies données en contrat, aucun ordre réel).
        </p>
      ) : (
        <div className="test-session-list" aria-label="Sessions créées">
          {sessions.map((session) => (
            <button
              className={`test-session-row ${selectedId === session.id ? 'selected' : ''}`}
              type="button"
              key={session.id}
              onClick={() => onSelect(session.id)}
            >
              <div>
                <strong>{session.id}</strong>
                <p>{session.note}</p>
              </div>
              <span className={`badge test-session-status ${session.status}`}>
                {statusLabels[session.status]}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
