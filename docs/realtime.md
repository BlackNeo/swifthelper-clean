# Dashboard temps réel (v1.0.0 — Phase 7)

## Objectif

Vue « temps réel » de la machine : actifs sélectionnés, stratégies par actif,
trades en cours, performance et mode actuel. Le « temps réel » est une vue
**calculée à la demande** — aucun timer, aucun abonnement, aucun réseau.

## Périmètre v1.0.0

- La machine est désactivée : `executionAllowed: false` dans tous les modes.
- La vue authentifiée (`/dashboard/realtime`) montre le **contrat** : zéro
  trade, zéro PnL, garde-fous actifs. Aucune donnée réelle n'existe encore.
- La démo publique (`/demo`) reprend la même vue avec des fixtures
  synthétiques marquées `DEMO-ALPHA/SYN` — aucune valeur réelle.

## Contenu de la vue

| Panneau | Contenu | Classe |
|---|---|---|
| ModeIndicator | mode (inactif/conseil/full-control) + garde-fous | `ModeIndicator` |
| ActiveAssetsPanel | 1 à 8 actifs sélectionnés par momentum | `ActiveAssetsPanel` |
| StrategiesPanel | 2 stratégies + KPI par actif | `StrategiesPanel` |
| TradesPanel | trades en cours (max 3, états open/closed/pending) | `TradesPanel` |
| PerformancePanel | PnL, drawdown, win rate, trades comptés | `PerformancePanel` |

## Niveaux d'accès (rôle-gating côté logique)

`src/lib/realtime.ts` — `realtimeAccessLevel(role)` :

| Rôle | Niveau | Stratégies | Trades | Performance |
|---|---|---|---|---|
| viewer | minimal | non | non | masquée |
| trader | limited | non | non | globale réelle |
| pro / admin / super_admin | partial | oui | oui | globale + par actif |
| god_mode | full | oui | oui | complète |

Invariants dans tous les cas : `executionAllowed: false`,
`killSwitchActive: true`, `riskVetoSovereign: true`.

## Contrôles de mode

La page réutilise `src/lib/modes.ts` (état local de session, non partagé avec
la page Modes en v1.0.0) :

- inactif / conseil : Admin et au-dessus (`canSwitchMode`) ;
- full-control : God Mode uniquement (`canStartFullControl`) — simulation de
  session de test, aucune exécution.

## Garde-fous

- Aucun timer, aucun `Date.now()`, aucun `Math.random`, aucun réseau.
- Trades plafonnés à `MACHINE_MAX_ORDERS` (3) dans `limitActiveTrades`.
- Actifs bornés entre 1 et `MACHINE_SELECTED_PAIRS` (8) via
  `selectAssetsByMomentum`.
- Aucune valeur affichée ne représente un solde ou un résultat réel.

## Références

- `src/lib/realtime.ts`, `src/lib/modes.ts`, `src/lib/strategies.ts`
- `src/pages/RealtimeDashboard.tsx`
- Tests : `tests/realtime.test.ts`
