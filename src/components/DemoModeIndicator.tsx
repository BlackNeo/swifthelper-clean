import type { DemoSnapshot } from '../lib/demo'

const modeLabels: Record<DemoSnapshot['mode'], string> = {
  inactive: 'Inactif',
  advice: 'Conseil',
  full_control: 'Full-control',
}

export function DemoModeIndicator({ snapshot }: { snapshot: DemoSnapshot }) {
  return (
    <section className="dashboard" aria-label="Mode actuel (démo)">
      <div className="section-heading">
        <div>
          <span className="label">Mode actuel</span>
          <h2>État de la machine (démo)</h2>
        </div>
        <span className={`demo-runtime ${snapshot.mode === 'inactive' ? 'stopped' : 'ready'}`}>
          {modeLabels[snapshot.mode]}
          {snapshot.fullControlActive ? ' · full-control actif' : ''}
        </span>
      </div>
      <p className="dashboard-note">
        Mode de démonstration : <code>executionAllowed</code> reste <code>false</code> quel
        que soit le mode affiché.
      </p>
      <div className="gonogo-list" aria-label="Garde-fous (démo)">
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
      </div>
    </section>
  )
}
