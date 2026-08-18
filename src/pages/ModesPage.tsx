import { useState } from 'react'
import {
  canStartFullControl,
  canSwitchMode,
  createEngineState,
  engineModes,
  setEngineMode,
  startFullControl,
  stopFullControl,
  type EngineMode,
} from '../lib/modes'
import type { UserRole } from '../lib/users'

const modeLabels: Record<EngineMode, { label: string; detail: string }> = {
  inactive: {
    label: 'Inactif',
    detail: 'Le moteur est arrêté : aucune sélection, aucun ordre.',
  },
  advice: {
    label: 'Conseil (défaut)',
    detail: 'Le moteur donne des conseils (métriques, paires) mais ne passe aucun ordre.',
  },
  full_control: {
    label: 'Full-control',
    detail: 'Simulation de session de test : le moteur « passerait » lui-même ses ordres. Aucune exécution en v1.0.0.',
  },
}

export default function ModesPage({ role }: { role: UserRole }) {
  const [state, setState] = useState(() => createEngineState())
  const [lastError, setLastError] = useState<string | null>(null)

  if (role !== 'god_mode' && role !== 'super_admin' && role !== 'admin' && role !== 'pro') {
    return (
      <section className="dashboard" aria-label="Accès refusé">
        <div className="section-heading">
          <div>
            <span className="label">Modes</span>
            <h2>Accès refusé</h2>
          </div>
          <span className="observe-state">rôle insuffisant</span>
        </div>
        <p className="dashboard-note">
          La gestion des modes est réservée à God Mode, Super-Admin, Admin et Pro (visualisation).
        </p>
      </section>
    )
  }

  const canSwitch = canSwitchMode(role)
  const canControl = canStartFullControl(role)

  function applyMode(mode: EngineMode) {
    setLastError(null)
    setState((current) => {
      if (mode === 'full_control') {
        const result = startFullControl(current, role)
        if (!result.ok) setLastError(result.error ?? 'refusé')
        return result.state
      }
      return setEngineMode(current, mode)
    })
  }

  return (
    <section className="dashboard" aria-label="Modes de fonctionnement">
      <div className="section-heading">
        <div>
          <span className="label">{role === 'god_mode' ? 'God Mode' : role === 'pro' ? 'Pro' : 'Administration'}</span>
          <h2>Modes de fonctionnement du moteur</h2>
        </div>
        <span className="observe-state">{state.mode}</span>
      </div>
      <p className="dashboard-note">
        Trois modes : inactif (moteur arrêté), conseil (par défaut, aucun ordre), full-control (simulation,
        God Mode uniquement pour le lancement). <code>executionAllowed</code> reste <code>false</code> partout.
      </p>

      <div className="mode-panel" aria-label="État du moteur">
        {engineModes.map((mode) => (
          <div className={`mode-row ${state.mode === mode ? 'active-mode' : ''}`} key={mode}>
            <div>
              <strong>{modeLabels[mode].label}</strong>
              <p>{modeLabels[mode].detail}</p>
            </div>
            {state.mode === mode && <span className="badge">mode actuel</span>}
          </div>
        ))}
      </div>

      {role !== 'pro' && (
        <div className="mode-actions" aria-label="Actions de mode">
          <button
            className="mode-button"
            type="button"
            disabled={!canSwitch || state.mode === 'inactive'}
            onClick={() => applyMode('inactive')}
          >
            Passer en inactif
          </button>
          <button
            className="mode-button"
            type="button"
            disabled={!canSwitch || state.mode === 'advice'}
            onClick={() => applyMode('advice')}
          >
            Passer en conseil
          </button>
          <button
            className="mode-button primary"
            type="button"
            disabled={!canControl || state.mode === 'full_control'}
            onClick={() => applyMode('full_control')}
          >
            Démarrer full-control
          </button>
          <button
            className="mode-button danger"
            type="button"
            disabled={!canControl || state.mode !== 'full_control'}
            onClick={() => applyMode('advice')}
          >
            Arrêter full-control
          </button>
        </div>
      )}

      {role === 'pro' && (
        <p className="read-only-note">
          Visualisation : le démarrage et l'arrêt du full-control sont réservés à God Mode (sessions de
          test). Le mode par défaut est « conseil ».
        </p>
      )}

      {lastError && <p className="dashboard-note">Action refusée : {lastError}</p>}

      <div className="strategy-core">
        <span className="label">Garde-fous du moteur</span>
        <div className="gonogo-list" aria-label="Invariants du moteur">
          <div className="gonogo-row">
            <strong>executionAllowed</strong>
            <span>{state.executionAllowed ? 'true' : 'false'}</span>
          </div>
          <div className="gonogo-row">
            <strong>killSwitchActive</strong>
            <span>{state.killSwitchActive ? 'true' : 'false'}</span>
          </div>
          <div className="gonogo-row">
            <strong>riskVetoSovereign</strong>
            <span>{state.riskVetoSovereign ? 'true' : 'false'}</span>
          </div>
          <div className="gonogo-row">
            <strong>fullControlActive</strong>
            <span>{state.fullControlActive ? 'true' : 'false'}</span>
          </div>
        </div>
      </div>

      <p className="read-only-note">
        En v1.0.0, le full-control est une simulation locale : aucun ordre réel, aucun broker, aucun réseau.
        Une exécution réelle nécessiterait un environnement live explicitement autorisé — décision humaine
        distincte, hors périmètre.
      </p>
    </section>
  )
}
