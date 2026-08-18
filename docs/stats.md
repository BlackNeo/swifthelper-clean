# Statistiques (v1.0.0 — Phase 7)

## Objectif

Menu et page de statistiques de la machine (`/dashboard/stats`) : performance
globale, par actif, par stratégie, trades historiques et export CSV — filtrés
par rôle. Le menu est intégré au shell de navigation (`StatsMenu`).

## Sections

| Section | Composant | Visibilité |
|---|---|---|
| Performance globale | bloc métriques (PnL, drawdown, win rate, trades) | tous les rôles (masquée pour viewer) |
| Performance par actif | `PerformanceChart` + `AssetPerformanceTable` | pro, admin, super_admin, god_mode |
| Performance par stratégie | `StrategyPerformanceTable` | god_mode |
| Trades historiques | `TradesHistoryTable` (10 max) | pro, admin, super_admin, god_mode |
| Export CSV | contrat (`buildExportPayload`) | admin, super_admin, god_mode |

## Filtrage par rôle (côté logique)

`src/lib/stats.ts` — `createStatsReport({ role, ... })` :

| Rôle | Global | Par actif | Par stratégie | Historique | Export |
|---|---|---|---|---|---|
| viewer | masqué | — | — | — | — |
| trader | réel | — | — | — | — |
| pro | réel | oui | — | oui (10) | — |
| admin / super_admin | réel | oui | — | oui (10) | oui |
| god_mode | réel | oui | oui | oui (10) | oui |

## Export CSV (contrat)

- Réservé à Admin, Super-Admin et God Mode (`canExportStats`).
- Le CSV est généré **en mémoire** (en-tête + lignes par actif + lignes de
  trades) : aucun téléchargement, aucune URL, aucun réseau.
- Pour les autres rôles, `buildExportPayload` renvoie `null`.

## Périmètre v1.0.0

- Aucune donnée réelle : le rapport authentifié est un contrat (zéros).
- La démo publique (`/demo`) fournit des fixtures synthétiques marquées
  (`createDemoStatsReport`), utilisées par les mêmes composants.

## Références

- `src/lib/stats.ts`, `src/pages/StatsPage.tsx`, `src/components/StatsMenu.tsx`
- Tests : `tests/stats.test.ts`
