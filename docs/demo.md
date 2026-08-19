# Démo publique (v1.0.0 — Phase 11)

## Objectif

Page `/demo` : **mode démo** — Dashboard de démonstration avec données mocks,
accessible publiquement, sans authentification. Objectif : présenter le produit
(actifs, stratégies, trades, performance, mode) sans exposer le cœur de
stratégie.

## Données mocks (`src/lib/demo.ts`)

Fixtures synthétiques, déterministes et marquées (`source: 'DEMO-ALPHA/SYN'`,
`synthetic: true`) :

| Donnée | Contenu |
|---|---|
| Actifs sélectionnés | 8 actifs classés par momentum (rank 1 à 8) |
| Stratégies par actif | 2 stratégies + KPI (risque par trade, lookback, trades parallèles) |
| Trades en cours | 3 maximum (ouvert / fermé / en attente), PnL synthétique |
| Performance | PnL, drawdown, win rate, trades comptés, fermés par SL/TP |
| Mode actuel | inactif / conseil (défaut) / full-control (affichage uniquement) |

Aucune horloge, aucun aléa, aucun réseau, aucune URL absolue.

## Composants

- `DemoModeIndicator` — mode actuel + garde-fous (`executionAllowed: false`,
  kill-switch, Risk/veto).
- `DemoAssetsPanel` — actifs sélectionnés (1 à 8, par momentum).
- `DemoStrategiesPanel` — 2 stratégies + KPI par actif.
- `DemoTradesPanel` — trades en cours (max 3, statuts).
- `DemoPerformancePanel` — PnL, drawdown, win rate, fermetures SL/TP.

`src/pages/DemoDashboard.tsx` assemble ces composants sur la route publique
`/demo` (rendue avec la bannière cookies), mode conseil par défaut.

## Garde-fous de la démo

- Toutes les données portent `synthetic: true` — aucune valeur ne représente un
  solde, un résultat ou un ordre réel.
- `executionAllowed: false`, `killSwitchActive: true`, `riskVetoSovereign:
  true` (invariants identiques à la vue authentifiée).
- Le cœur de stratégie (Sentinel, Selector, Risk, ML) n'est ni référencé ni
  documenté dans les fixtures — vérifié par `tests/demo-mode.test.ts`.
- Le mode « full-control » n'est qu'un badge : aucun lancement, aucune
  exécution.

## Sessions de test

Les sessions de test grandeur nature (God Mode, `/dashboard/test-sessions`)
sont documentées dans `docs/test-sessions.md` — elles restent des simulations
(full-control, paper-trading, aucun ordre réel) avec surveillance des métriques
et arrêt d'urgence.

## Références

- `src/lib/demo.ts`, `src/pages/DemoDashboard.tsx`, composants `Demo*`
- Tests : `tests/demo-mode.test.ts`, `tests/demo.test.ts`
