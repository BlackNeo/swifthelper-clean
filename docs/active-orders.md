# Encart des ordres en cours + injections des données de test/démo — v1.0.0, Phase 13

**Projet :** SwiftHelper Clean
**Référence :** `main = v1.0.0^{} = 8eaef2b69aab4e6a5595c088fa8998506751fc2c`
**Nature :** encart des ordres en cours (données de test/démo) + injection des données mocks
dans les affichages existants.

---

## 1. Objectif

- Afficher un **encart des ordres en cours** (état, prix, volume, SL/TP, PnL) dans les
  dashboards, la démo publique et la page des sessions de test.
- **Injecter les données de test/démo** (`src/lib/demo.ts`) dans les affichages correspondants :
  vue temps réel et page des stratégies, avec bascule machine/démo.

## 2. Fichiers créés

| Fichier | Rôle |
| --- | --- |
| `src/lib/active-orders.ts` | Données des ordres en cours : 3 ordres max (plafond global `MACHINE_MAX_ORDERS`), statuts open/pending/closed, côtés long/short, SL/TP cohérents avec le Risk Engine (entrée × (1 − 2 %) / × (1 + 4 %)), `synthetic: true`. |
| `src/components/ActiveOrdersPanel.tsx` | Encart : liste des ordres, statuts colorés, prix entrée/cours/SL/TP, PnL, capacité de lancement. |

## 3. Intégration

`ActiveOrdersPanel` est intégré dans :

- les 6 dashboards par rôle (`GodModeDashboard`, `SuperAdminDashboard`, `AdminDashboard`,
  `ProDashboard`, `TraderDashboard`, `ViewerDashboard`) — le « Dashboard » principal de la
  v1.0.0 étant rôle-gaté ;
- `DemoDashboard` (page publique `/demo`) ;
- `TestSessionsPage` (God Mode) — surveillance des ordres pendant la gestion des sessions.

## 4. Injections des données de test/démo

| Affichage | Injection |
| --- | --- |
| **Temps réel** (`RealtimeDashboard`) | Bascule « Vue machine (contrat) » / « Vue démo (mocks) » : la vue démo utilise `createDemoRealtimeSnapshot(role, mode)` (fixtures DEMO-ALPHA/SYN) ; aucun timer, aucun réseau. |
| **Stratégies** (`StrategiesPage`) | Bascule « Configuration machine » / « Aperçu démo (mocks) » : affiche `assetStrategies` (contrat) ou `demoStrategies` (`src/lib/demo.ts`) avec note explicite. |
| **Dashboard** (rôles) | Encart `ActiveOrdersPanel` (données de test/démo `active-orders`) + `LiveConstantsPanel` déjà en place. |

## 5. Garde-fous

- **Aucun ordre réel** : `executionAllowed: false`, données marquées `synthetic: true`,
  plafond global de 3 ordres vérifié (`activeOrdersAreValid()`, `canOpenMoreOrders()`).
- Aucune URL, aucun `fetch`, aucun timer, aucun `Date.now`/`Math.random` dans les nouveaux
  fichiers (vérifié par test).
- Aucun changement métier : `src/` sentinel/selector/risk/paper/ml intact.

## 6. Fichiers modifiés / créés

- Créés : `src/lib/active-orders.ts`, `src/components/ActiveOrdersPanel.tsx`,
  `tests/active-orders.test.ts`, ce document.
- Modifiés : les 6 dashboards, `DemoDashboard.tsx`, `TestSessionsPage.tsx`,
  `RealtimeDashboard.tsx`, `StrategiesPage.tsx`, `src/lib/realtime.ts`
  (`createDemoRealtimeSnapshot(role, mode)`), `src/styles.css`.
- Inchangés : `bun.lock`, `package.json`, `src/` métier.
