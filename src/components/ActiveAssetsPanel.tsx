import type { RealtimeSnapshot } from '../lib/realtime'

export function ActiveAssetsPanel({ snapshot }: { snapshot: RealtimeSnapshot }) {
  return (
    <section className="dashboard" aria-label="Actifs sélectionnés">
      <div className="section-heading">
        <div>
          <span className="label">Actifs sélectionnés</span>
          <h2>Sélection par momentum</h2>
        </div>
        <span className="observe-state">
          {snapshot.selectedAssets.length} / {snapshot.maxAssets}
        </span>
      </div>
      <p className="dashboard-note">
        Le Selector classe les actifs par momentum ; le moteur en retient entre 1 et{' '}
        {snapshot.maxAssets}. Classement actuel : ordre canonique des paires synthétiques.
      </p>
      {snapshot.selectedAssets.length === 0 ? (
        <p className="metrics-empty">Aucun actif sélectionné (moteur inactif).</p>
      ) : (
        <div className="asset-grid" aria-label="Actifs retenus">
          {snapshot.selectedAssets.map((asset, index) => (
            <article className="asset-card" key={asset}>
              <span className="label">#{index + 1}</span>
              <h3>{asset}</h3>
              <p className="asset-meta">
                {index < 3 ? 'momentum élevé' : index < 6 ? 'momentum moyen' : 'momentum suivi'}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
