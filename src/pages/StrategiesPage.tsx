import { useState } from 'react'
import { demoAssets, demoStrategies } from '../lib/demo'
import {
  assetStrategies,
  canLaunchParallelTrade,
  getAssets,
  selectAssetsByMomentum,
  strategyIds,
} from '../lib/strategies'
import { MACHINE_MAX_ORDERS, MACHINE_SELECTED_PAIRS, machinePairs } from '../lib/machine'
import type { UserRole } from '../lib/users'

const strategyLabels: Record<string, string> = {
  'trend-following': 'Trend-following',
  'mean-reversion': 'Mean-reversion',
  breakout: 'Breakout',
  momentum: 'Momentum',
}

const momentumRank = [...machinePairs]

export default function StrategiesPage({ role }: { role: UserRole }) {
  if (role !== 'god_mode' && role !== 'pro') {
    return (
      <section className="dashboard" aria-label="Accès refusé">
        <div className="section-heading">
          <div>
            <span className="label">Stratégies</span>
            <h2>Accès refusé</h2>
          </div>
          <span className="observe-state">rôle insuffisant</span>
        </div>
        <p className="dashboard-note">
          La configuration des stratégies est réservée à God Mode ; la visualisation aux rôles Pro et
          supérieurs. Votre rôle ne permet pas de consulter cette page.
        </p>
      </section>
    )
  }

  const isGodMode = role === 'god_mode'
  const selectedAssets = selectAssetsByMomentum(momentumRank, 4)
  // Injection des données de test/démo (v1.0.0 — Phase 13) : bascule entre la
  // configuration machine (contrat) et les fixtures synthétiques de démo.
  const [view, setView] = useState<'machine' | 'demo'>('machine')
  const strategiesSource = view === 'demo' ? demoStrategies : assetStrategies
  const assetsSource = view === 'demo' ? demoAssets.map((asset) => asset.symbol) : getAssets()

  return (
    <section className="dashboard" aria-label="Stratégies par actif">
      <div className="section-heading">
        <div>
          <span className="label">{isGodMode ? 'God Mode' : 'Pro'}</span>
          <h2>{isGodMode ? 'Configuration des stratégies par actif' : 'Stratégies sélectionnées et KPI'}</h2>
        </div>
        <span className="observe-state">{isGodMode ? 'configuration' : 'visualisation'}</span>
      </div>
      <p className="dashboard-note">
        Chaque actif retient <strong>deux stratégies</strong> adaptées, chacune avec ses KPI (risque par
        trade, fenêtre de lookback, trades parallèles). Les {strategyIds.length} stratégies disponibles :
        {strategyIds.map((id) => ` ${strategyLabels[id]}`).join(',')}.
      </p>

      <div className="mode-actions" aria-label="Source des données des stratégies">
        <button
          className={`mode-button${view === 'machine' ? ' active' : ''}`}
          type="button"
          onClick={() => setView('machine')}
        >
          Configuration machine
        </button>
        <button
          className={`mode-button${view === 'demo' ? ' active' : ''}`}
          type="button"
          onClick={() => setView('demo')}
        >
          Aperçu démo (mocks)
        </button>
      </div>
      {view === 'demo' && (
        <p className="dashboard-note">
          Aperçu des fixtures synthétiques de démonstration (DEMO-ALPHA/SYN) : valeurs marquées,
          aucune donnée réelle, aucun ordre.
        </p>
      )}

      <div className="asset-grid" aria-label="Stratégies et KPI par actif">
        {assetsSource.map((asset) => {
          const strategies = strategiesSource.filter((entry) => entry.asset === asset)
          return (
            <article className="asset-card" key={asset}>
              <span className="label">{asset}</span>
              {strategies.map((entry) => (
                <div className="gonogo-row" key={entry.strategy}>
                  <div>
                    <strong>{strategyLabels[entry.strategy]}</strong>
                    <small>risque {entry.kpi.riskPerTradePct} % / trade</small>
                  </div>
                  <div className="kpi-list">
                    <span className="kpi-chip">lookback {entry.kpi.lookbackBars} barres</span>
                    <span className="kpi-chip">max {entry.kpi.maxParallelTrades} trade(s)</span>
                  </div>
                </div>
              ))}
            </article>
          )
        })}
      </div>

      <div className="strategy-core">
        <span className="label">Sélection des actifs</span>
        <h3>Entre 1 et {MACHINE_SELECTED_PAIRS} actifs, classés par momentum</h3>
        <p className="dashboard-note">
          Le Selector classe les actifs par momentum ; le moteur en retient entre 1 et {MACHINE_SELECTED_PAIRS}.
          Exemple de sélection (démonstration, rang fixe) : {selectedAssets.join(' · ')}.
        </p>
        <p className="dashboard-note">
          Trades en parallèle : plafond global de {MACHINE_MAX_ORDERS}. Capacité de lancement d'un trade
          supplémentaire : {canLaunchParallelTrade(2) ? 'oui' : 'non'} (2 actifs déjà ouverts) — le plafond
          s'arrête à {MACHINE_MAX_ORDERS} simultanés.
        </p>
      </div>

      {isGodMode ? (
        <p className="read-only-note">
          Configuration documentaire : toute modification des constantes (src/lib/strategies.ts) nécessite un
          nouveau tag et un réalignement package.json (gouvernance Sprint 17). Aucune exécution.
        </p>
      ) : (
        <p className="read-only-note">
          Visualisation à titre de conseil : la sélection finale et le go/no-go restent une décision de
          l'utilisateur. Aucun ordre n'est passé.
        </p>
      )}
    </section>
  )
}
