// Métriques SaaS — filtrage par rôle, pur et déterministe.
//
// Les « endpoints » /metrics/* demandés sont exprimés ici comme des fonctions
// pures : cette base n'a pas de serveur d'exécution (Vite SPA uniquement).
// Les valeurs sont synthétiques et ne représentent aucun solde réel.

import { requireRole, type UserRole } from './users'

export type Metric = {
  id: string
  label: string
  minimumRole: UserRole
  exact: string
  masked: string
}

export const metrics: readonly Metric[] = [
  { id: 'performance', label: 'Performance globale', minimumRole: 'viewer', exact: '+0.00 %', masked: '—' },
  { id: 'pnl', label: 'PnL journalier (paper)', minimumRole: 'trader', exact: '0.00 USDT', masked: '••••' },
  { id: 'exposure', label: 'Exposition courante', minimumRole: 'trader', exact: '0 %', masked: '••••' },
  { id: 'equity', label: 'Équité du portefeuille', minimumRole: 'admin', exact: '0.00 USDT', masked: '••••' },
  { id: 'drawdown', label: 'Drawdown max (stratégie)', minimumRole: 'god_mode', exact: '0 %', masked: '••••' },
  { id: 'sharpe', label: 'Sharpe (stratégie)', minimumRole: 'god_mode', exact: '0.00', masked: '••••' },
]

export type VisibleMetric = {
  id: string
  label: string
  value: string
  masked: boolean
}

export function getMetricsForRole(role: UserRole): VisibleMetric[] {
  return metrics
    .filter((metric) => requireRole(role, metric.minimumRole))
    .map((metric) => {
      const exact = role === 'god_mode'
      return {
        id: metric.id,
        label: metric.label,
        value: exact ? metric.exact : metric.masked,
        masked: !exact,
      }
    })
}
