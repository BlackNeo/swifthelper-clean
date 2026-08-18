import { useState } from 'react'
import { AppLink } from '../components/AppLink'
import { AssetPerformanceTable } from '../components/AssetPerformanceTable'
import { PerformanceChart } from '../components/PerformanceChart'
import { StrategyPerformanceTable } from '../components/StrategyPerformanceTable'
import { TradesHistoryTable } from '../components/TradesHistoryTable'
import { buildExportPayload, createStatsReport, type StatsReport } from '../lib/stats'
import type { UserRole } from '../lib/users'

export default function StatsPage({ role }: { role: UserRole }) {
  // Rapport « contrat » : aucune donnée réelle en v1.0.0 (machine désactivée).
  // La démo publique (DEMO-ALPHA/SYN) est disponible sur /demo.
  const [report] = useState<StatsReport>(() => createStatsReport({ role, dataKind: 'contract' }))
  const exportPayload = buildExportPayload(report, role)
  const global = report.global

  return (
    <>
      <section className="dashboard" aria-label="Performance globale">
        <div className="section-heading">
          <div>
            <span className="label">Performance globale</span>
            <h2>Vue d'ensemble</h2>
          </div>
          <span className="observe-state">
            {report.dataKind === 'demo' ? 'synthétique' : 'contrat local'}
          </span>
        </div>
        <div className="metrics-grid" aria-label="Indicateurs globaux">
          <article className="metrics-metric">
            <span className="label">PnL</span>
            <strong className={global.masked ? 'masked' : ''}>
              {global.masked ? '—' : `${global.pnl >= 0 ? '+' : ''}${global.pnl.toFixed(2)}`}
            </strong>
            {global.masked && <small>valeur masquée (rôle insuffisant)</small>}
          </article>
          <article className="metrics-metric">
            <span className="label">Drawdown</span>
            <strong className={global.masked ? 'masked' : ''}>
              {global.masked ? '—' : `${global.drawdownPct.toFixed(1)}%`}
            </strong>
          </article>
          <article className="metrics-metric">
            <span className="label">Win rate</span>
            <strong className={global.masked ? 'masked' : ''}>
              {global.masked || global.winRatePct === null
                ? '—'
                : `${global.winRatePct.toFixed(1)}%`}
            </strong>
          </article>
          <article className="metrics-metric">
            <span className="label">Trades comptés</span>
            <strong className={global.masked ? 'masked' : ''}>
              {global.masked ? '—' : global.tradesCount}
            </strong>
          </article>
        </div>
      </section>

      <section className="dashboard" aria-label="Graphique de performance">
        <div className="section-heading">
          <div>
            <span className="label">Graphique</span>
            <h2>Performance par actif</h2>
          </div>
        </div>
        <PerformanceChart byAsset={report.byAsset} />
      </section>

      <AssetPerformanceTable byAsset={report.byAsset} />
      <StrategyPerformanceTable byStrategy={report.byStrategy} />
      <TradesHistoryTable history={report.history} />

      <section className="dashboard" aria-label="Export">
        <div className="section-heading">
          <div>
            <span className="label">Export</span>
            <h2>Export des statistiques</h2>
          </div>
          <span className="observe-state">csv · contrat</span>
        </div>
        {report.exportAvailable ? (
          <>
            <p className="dashboard-note">
              Le format CSV est généré en mémoire (aucun téléchargement, aucune URL, aucun
              réseau). Réservé à Admin, Super-Admin et God Mode.
            </p>
            <details className="export-details">
              <summary>Afficher le payload CSV ({exportPayload?.split('\n').length ?? 0} lignes)</summary>
              <pre className="export-payload">{exportPayload ?? ''}</pre>
            </details>
          </>
        ) : (
          <p className="dashboard-note">
            L'export est réservé à Admin, Super-Admin et God Mode. Votre rôle ne permet pas
            d'exporter les statistiques.
          </p>
        )}
      </section>

      <p className="read-only-note">
        Statistiques « contrat » : aucune donnée réelle n'existe en v1.0.0 (machine désactivée,
        zéro trade). La démo visuelle avec fixtures synthétiques est disponible sur{' '}
        <AppLink to="/demo" className="cookie-link">
          /demo
        </AppLink>
        .
      </p>
    </>
  )
}
