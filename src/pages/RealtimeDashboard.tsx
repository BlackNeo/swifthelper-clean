import { useState } from 'react'
import { ActiveAssetsPanel } from '../components/ActiveAssetsPanel'
import { ModeIndicator } from '../components/ModeIndicator'
import { PerformancePanel } from '../components/PerformancePanel'
import { StrategiesPanel } from '../components/StrategiesPanel'
import { TradesPanel } from '../components/TradesPanel'
import {
  createDemoRealtimeSnapshot,
  createRealtimeSnapshot,
  type RealtimeSnapshot,
} from '../lib/realtime'
import {
  canStartFullControl,
  canSwitchMode,
  createEngineState,
  setEngineMode,
  startFullControl,
  stopFullControl,
} from '../lib/modes'
import type { UserRole } from '../lib/users'

export default function RealtimeDashboard({ role }: { role: UserRole }) {
  // État local de session : non partagé avec la page Modes en v1.0.0 (aucune
  // persistance). Le mode par défaut est « conseil » (aucun ordre).
  const [state, setState] = useState(() => createEngineState())
  const [lastError, setLastError] = useState<string | null>(null)
  // Source des données : « machine » (contrat, aucune donnée réelle) ou
  // « démo » (fixtures synthétiques marquées DEMO-ALPHA/SYN). Injection des
  // données de test/démo (v1.0.0 — Phase 13) : aucun timer, aucun réseau.
  const [view, setView] = useState<'machine' | 'demo'>('machine')

  const snapshot: RealtimeSnapshot =
    view === 'demo'
      ? createDemoRealtimeSnapshot(role, state.mode)
      : createRealtimeSnapshot({
          role,
          mode: state.mode,
          dataKind: 'contract',
        })

  const canSwitch = canSwitchMode(role)
  const canControl = canStartFullControl(role)

  function applyMode(mode: 'inactive' | 'advice') {
    setLastError(null)
    setState((current) => setEngineMode(current, mode))
  }

  function applyFullControl(action: 'start' | 'stop') {
    setLastError(null)
    setState((current) => {
      const result = action === 'start' ? startFullControl(current, role) : stopFullControl(current, role)
      if (!result.ok) setLastError(result.error ?? 'refusé')
      return result.state
    })
  }

  return (
    <>
      <div className="mode-actions" aria-label="Source des données de la vue temps réel">
        <button
          className={`mode-button${view === 'machine' ? ' active' : ''}`}
          type="button"
          onClick={() => setView('machine')}
        >
          Vue machine (contrat)
        </button>
        <button
          className={`mode-button${view === 'demo' ? ' active' : ''}`}
          type="button"
          onClick={() => setView('demo')}
        >
          Vue démo (mocks)
        </button>
      </div>
      <ModeIndicator snapshot={snapshot} />
      <div className="mode-actions" aria-label="Contrôles de mode de la vue temps réel">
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
          onClick={() => applyFullControl('start')}
        >
          Démarrer full-control
        </button>
        <button
          className="mode-button danger"
          type="button"
          disabled={!canControl || state.mode !== 'full_control'}
          onClick={() => applyFullControl('stop')}
        >
          Arrêter full-control
        </button>
      </div>
      {lastError && <p className="dashboard-note">Action refusée : {lastError}</p>}
      <ActiveAssetsPanel snapshot={snapshot} />
      <StrategiesPanel snapshot={snapshot} />
      <TradesPanel snapshot={snapshot} />
      <PerformancePanel performance={snapshot.performance} />
      <p className="read-only-note">
        Vue « temps réel » calculée à la demande : aucun timer, aucun abonnement, aucun ordre.
        Le full-control reste une simulation de session de test (God Mode uniquement).
      </p>
    </>
  )
}
