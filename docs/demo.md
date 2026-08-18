# Démo publique (v1.0.0 — Phase 7)

## Objectif

Page `/demo` : reprise visuelle du Dashboard temps réel avec des données de
démo, accessible sans authentification. Objectif : présenter le produit
(actifs, stratégies, trades, performance) sans exposer le cœur de stratégie.

## Contenu

- Même panneaux que `RealtimeDashboard` : ModeIndicator, ActiveAssetsPanel,
  StrategiesPanel, TradesPanel, PerformancePanel.
- Niveau de rôle « pro » : visuel complet hors détail réservé à God Mode
  (performance par stratégie).
- Fixtures synthétiques marquées `DEMO-ALPHA/SYN` :
  `createDemoRealtimeSnapshot('pro')` (mode conseil, 3 trades de démo, PnL et
  win rate fictifs).

## Garde-fous de la démo

- Toutes les données portent le drapeau `synthetic: true` — aucune valeur ne
  représente un solde, un résultat ou un ordre réel.
- `executionAllowed: false`, `killSwitchActive: true`, `riskVetoSovereign:
  true` (invariants identiques à la vue authentifiée).
- Aucun timer, aucun réseau, aucune URL absolue.
- Le cœur de stratégie (Sentinel, Selector, Risk, ML) n'est ni référencé ni
  documenté dans les fixtures — vérifié par `tests/demo.test.ts`.

## Navigation

- `/demo` : route publique (`src/App.tsx`), rendue avec la bannière cookies.
- CTA vers `/login` pour accéder à la vue authentifiée.

## Références

- `src/pages/DemoDashboard.tsx`, `src/lib/realtime.ts` (fixtures)
- Tests : `tests/demo.test.ts`
