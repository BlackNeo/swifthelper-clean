import { computeSlTpLevels, type SlTpLevels } from '../risk/engine'
import type { RealtimeSnapshot, RealtimeTrade } from '../lib/realtime'

const statusLabels: Record<RealtimeTrade['status'], string> = {
  open: 'Ouvert',
  closed: 'Fermé',
  pending: 'En attente',
}

// Prix d'entrée synthétique des fixtures de démonstration (DEMO-ALPHA/SYN) :
// illustre les niveaux SL/TP par défaut du Risk Engine (SL −2 %, TP +4 %,
// soit pour une entrée à 100 : SL 98 / TP 104). Aucune valeur réelle.
const DEMO_ENTRY_PRICE = 100

function resolveEntryPrice(trade: RealtimeTrade, entryPriceByAsset: Record<string, number> | undefined): number | null {
  if (entryPriceByAsset && Number.isFinite(entryPriceByAsset[trade.asset])) {
    return entryPriceByAsset[trade.asset]
  }
  // En v1.0.0 aucun prix réel n'existe : seules les fixtures synthétiques
  // exposent un prix d'entrée illustratif ; sinon « — » (aucun niveau).
  return trade.synthetic ? DEMO_ENTRY_PRICE : null
}

function formatLevels(entryPrice: number): SlTpLevels | null {
  return computeSlTpLevels(entryPrice)
}

export function TradesPanel({
  snapshot,
  entryPriceByAsset,
}: {
  snapshot: RealtimeSnapshot
  entryPriceByAsset?: Record<string, number>
}) {
  return (
    <section className="dashboard" aria-label="Trades en cours">
      <div className="section-heading">
        <div>
          <span className="label">Trades en cours</span>
          <h2>Positions de la machine</h2>
        </div>
        <span className="observe-state">
          {snapshot.activeTrades.length} / {snapshot.maxParallelTrades} max
        </span>
      </div>
      <p className="dashboard-note">
        La machine peut lancer jusqu'à {snapshot.maxParallelTrades} trades en parallèle, en
        sélectionnant en continu les meilleures paires stratégie/crypto. Aucune exécution réelle
        en v1.0.0. Les niveaux SL/TP sont calculés par le Risk Engine (défauts : SL −2 %, TP +4 %).
      </p>
      {snapshot.activeTrades.length === 0 ? (
        <p className="metrics-empty">
          Aucun trade en cours : la machine est désactivée (exécution interdite). Cette vue
          montre les positions uniquement en mode « conseil » ou « full-control » de démonstration.
        </p>
      ) : (
        <div className="trade-list" aria-label="Trades affichés">
          {snapshot.activeTrades.map((trade) => {
            const entry = resolveEntryPrice(trade, entryPriceByAsset)
            const levels = entry === null ? null : formatLevels(entry)
            return (
              <article className="trade-row" key={trade.id}>
                <div>
                  <strong>{trade.asset}</strong>
                  <p>
                    {trade.strategy} · {trade.synthetic ? 'fixture synthétique' : 'contrat local'}
                  </p>
                </div>
                <div className="trade-sltp" aria-label="Niveaux SL/TP">
                  <span className="label">SL</span>
                  <strong>{levels === null ? '—' : levels.stopLoss.toFixed(2)}</strong>
                  <span className="label">TP</span>
                  <strong>{levels === null ? '—' : levels.takeProfit.toFixed(2)}</strong>
                </div>
                <span className={`badge trade-status ${trade.status}`}>{statusLabels[trade.status]}</span>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
