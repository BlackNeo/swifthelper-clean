import type { RealtimeSnapshot } from '../lib/realtime'

const modeLabels: Record<RealtimeSnapshot['mode'], string> = {
  inactive: 'Inactif',
  advice: 'Conseil',
  full_control: 'Full-control',
}

export function ModeIndicator({ snapshot }: { snapshot: RealtimeSnapshot }) {
  return (
    <section className="dashboard" aria-label="Mode actuel de la machine">
      <div className="section-heading">
        <div>
          <span className="label">Mode actuel</span>
          <h2>État de la machine</h2>
        </div>
        <span className={`demo-runtime ${snapshot.mode === 'inactive' ? 'stopped' : 'ready'}`}>
          {modeLabels[snapshot.mode]}
          {snapshot.fullControlActive ? ' · full-control actif' : ''}
        </span>
      </div>
      <p className="dashboard-note">
        Vue temps réel calculée à la demande — aucun timer, aucun ordre. En v1.0.0,{' '}
        <code>executionAllowed</code> reste <code>false</code> quel que soit le mode.
      </p>
      <div className="gonogo-list" aria-label="Garde-fous du moteur">
        <div className="gonogo-row">
          <strong>executionAllowed</strong>
          <span>{snapshot.executionAllowed ? 'true' : 'false'}</span>
        </div>
        <div className="gonogo-row">
          <strong>killSwitchActive</strong>
          <span>{snapshot.killSwitchActive ? 'true' : 'false'}</span>
        </div>
        <div className="gonogo-row">
          <strong>riskVetoSovereign</strong>
          <span>{snapshot.riskVetoSovereign ? 'true' : 'false'}</span>
        </div>
        <div className="gonogo-row">
          <strong>fullControlActive</strong>
          <span>{snapshot.fullControlActive ? 'true' : 'false'}</span>
        </div>
      </div>
    </section>
  )
}
