# Suppression des anciens éléments des Sprints (v1.0.0 — Phase 10 ter)

## Objectif

Épurer le Dashboard : les anciennes sections de démonstration des Sprints
(18–20 et antérieurs) étaient rendues **en bas de chaque vue authentifiée**
(`/dashboard/*`), ce qui gênait la navigation et n'apportait plus de valeur.
Option retenue : **suppression complète** (les contenus préparatoires
n'étaient plus utiles au produit v1.0.0).

## Sections supprimées

Toutes ces sections étaient rendues par `AuthenticatedShell`
(`src/App.tsx`) après la page active :

| Section (classe) | Origine |
|---|---|
| Hero « SWIFTHELPER / CLEAN FOUNDATION » + statut backend | héritage template |
| État du projet (grid : Frontend / Groupes / Sessions / Périmètre) | héritage template |
| Groupes et permissions (`demo-section`) | Sprint 04–05 |
| Sessions de démonstration (`demo-section`) | Sprint 05 |
| Observation contrôlée (`observe-panel`) | Sprint 06 |
| Démonstrateur contrôlé (`demo-control-panel`, « Sprint 06 ») | Sprint 06 |
| Portefeuille virtuel de démonstration (`portfolio-panel`, « Sprint 07 ») | Sprint 07 |
| Journal d'audit de démonstration (`audit-panel`) | Sprint 07 |
| Providers en lecture seule (`provider-panel`, « Sprint 08 ») | Sprint 08 |
| Note de périmètre (`scope-note`) | héritage template |

## Logique associée retirée

Tous les imports, constantes, états et fonctions devenus morts ont été
supprimés avec les sections (aucun code mort laissé) :

- imports : `data/demo-*`, `domain/{groups,permissions,demo-controls,audit,portfolio}`,
  `providers/{registry,binance-readonly,okx-readonly,types}`,
  `lib/{access-control,observation-analysis,supabase}` ;
- état local : `demoRunning`, `providerRegistry` (et `changeProvider`) ;
- constantes : `statusCopy`, `observationAnalysis`, `demoPortfolio`,
  `demoSnapshot`, validations, `initialProviderRegistry`, libellés et
  `permissionsFor`.

## État du shell après épuration

`AuthenticatedShell` ne contient plus que :

1. la barre de session (identité + déconnexion) ;
2. la navigation produit (Tableau de bord, Stratégies, Modes, Temps réel,
   Statistiques, Sessions de test selon le rôle) ;
3. la page active (dashboard par rôle, stratégies, modes, temps réel,
   statistiques, sessions de test).

Les routes publiques (`/`, `/login`, `/audit`, `/legal`, `/terms`,
`/privacy`, `/contact`, `/demo`) sont inchangées. Aucune modification de
`src/` métier (sentinel, selector, risk, paper, ml, scheduler, worker,
notifications, exports) : les garde-fous RC restent intacts.

## Références

- `src/App.tsx` (shell épuré)
- Tests : `tests/sprints-removed.test.ts`
