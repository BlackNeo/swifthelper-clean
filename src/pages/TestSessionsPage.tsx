import { useState } from 'react'
import { ActiveOrdersPanel } from '../components/ActiveOrdersPanel'
import { LiveConstantsPanel } from '../components/LiveConstantsPanel'
import { TestSessionControls } from '../components/TestSessionControls'
import { TestSessionDetail } from '../components/TestSessionDetail'
import { TestSessionList } from '../components/TestSessionList'
import {
  canManageTestSessions,
  createTestSession,
  emergencyStopTestSession,
  pauseTestSession,
  resumeTestSession,
  startTestSession,
  stopTestSession,
  type TestSession,
} from '../lib/test-sessions'
import type { UserRole } from '../lib/users'

export default function TestSessionsPage({ role }: { role: UserRole }) {
  const [sessions, setSessions] = useState<TestSession[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [lastError, setLastError] = useState<string | null>(null)

  if (!canManageTestSessions(role)) {
    return (
      <section className="dashboard" aria-label="Accès refusé">
        <div className="section-heading">
          <div>
            <span className="label">Sessions de test</span>
            <h2>Accès refusé</h2>
          </div>
          <span className="observe-state">rôle insuffisant</span>
        </div>
        <p className="dashboard-note">
          Les sessions de test grandeur nature sont réservées à God Mode (sessions de test
          contrôlées). Votre rôle ne permet pas d'y accéder.
        </p>
      </section>
    )
  }

  const selected = sessions.find((session) => session.id === selectedId) ?? null

  function apply(result: { ok: boolean; session: TestSession; error?: string }) {
    setLastError(result.ok ? null : (result.error ?? 'refusé'))
    if (result.ok) {
      setSessions((current) => current.map((session) => (session.id === result.session.id ? result.session : session)))
    }
  }

  function handleCreate() {
    setLastError(null)
    const session = createTestSession(sessions.length + 1)
    setSessions((current) => [...current, session])
    setSelectedId(session.id)
  }

  return (
    <>
      <section className="dashboard" aria-label="Sessions de test grandeur nature">
        <div className="section-heading">
          <div>
            <span className="label">God Mode</span>
            <h2>Sessions de test grandeur nature</h2>
          </div>
          <span className="observe-state">full-control simulé</span>
        </div>
        <p className="dashboard-note">
          Sessions de test en full-control simulé : vraies données des API publiques
          documentées (en contrat, aucune lecture distante), paper-trading uniquement,
          aucun ordre réel, aucun réseau privé.
        </p>
        <div className="mode-actions" aria-label="Création de session">
          <button className="mode-button primary" type="button" onClick={handleCreate}>
            Créer une session
          </button>
        </div>
      </section>

      <LiveConstantsPanel />
      <ActiveOrdersPanel />

      {lastError && <p className="dashboard-note">Action refusée : {lastError}</p>}

      <TestSessionList sessions={sessions} selectedId={selectedId} onSelect={setSelectedId} />
      {selected && <TestSessionDetail session={selected} />}
      <TestSessionControls
        session={selected}
        onStart={() => selected && apply(startTestSession(selected, role))}
        onPause={() => selected && apply(pauseTestSession(selected, role))}
        onResume={() => selected && apply(resumeTestSession(selected, role))}
        onStop={() => selected && apply(stopTestSession(selected, role))}
        onEmergencyStop={() => selected && apply(emergencyStopTestSession(selected, role))}
      />
      <p className="read-only-note">
        Aucune exécution réelle : les ordres, la terminaison de positions et les rapports
        d'urgence restent des contrats désactivés en v1.0.0. Le lancement d'une session avec
        données live réelles nécessitera une autorisation explicite — décision humaine.
      </p>
    </>
  )
}
