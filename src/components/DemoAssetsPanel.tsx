import type { DemoSnapshot } from '../lib/demo'

export function DemoAssetsPanel({ snapshot }: { snapshot: DemoSnapshot }) {
  return (
    <section className="dashboard" aria-label="Actifs sélectionnés (démo)">
      <div className="section-heading">
        <div>
          <span className="label">Actifs sélectionnés</span>
          <h2>Sélection par momentum</h2>
        </div>
        <span className="observe-state">
          {snapshot.assets.length} / {snapshot.maxAssets}
        </span>
      </div>
      <p className="dashboard-note">
        Le Selector classe les actifs par momentum ; le moteur en retient entre 1 et{' '}
        {snapshot.maxAssets}. Données de démonstration (source : DEMO-ALPHA/SYN).
      </p>
      <div className="asset-grid" aria-label="Actifs retenus (démo)">
        {snapshot.assets.map((asset) => (
          <article className="asset-card" key={asset.symbol}>
            <span className="label">#{asset.rank}</span>
            <h3>{asset.symbol}</h3>
            <p className="asset-meta">momentum {asset.momentum}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
