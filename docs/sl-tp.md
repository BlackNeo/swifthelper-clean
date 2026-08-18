# Gestion des SL/TP dans le moteur de décision (v1.0.0 — Phase 7 bis)

## Objectif

Le Risk Engine gère les Stop-Loss (SL) et Take-Profit (TP) de chaque trade :

- **Stop-Loss** : seuil de perte maximale par trade (défaut : **−2 %**).
- **Take-Profit** : seuil de gain maximal par trade (défaut : **+4 %**).

## Calcul des niveaux

`computeSlTpLevels(entryPrice, slPct = 2, tpPct = 4)` — `src/risk/engine.ts` :

- niveau SL = `prix d'entrée × (1 − SL%)` ;
- niveau TP = `prix d'entrée × (1 + TP%)`.

Exemple : entrée à 100, SL −2 %, TP +4 % → **SL 98**, **TP 104**.

Entrées invalides (prix ≤ 0, pourcentages ≤ 0, non finis) → `null`
(fail-closed : aucun niveau calculable).

## Surveillance des trades en cours

`monitorSlTp(entryPrice, currentPrice, slPct, tpPct)` :

| Condition | Résultat |
|---|---|
| `currentPrice ≤ SL` | fermeture par **SL** (perte plafonnée) |
| `currentPrice ≥ TP` | fermeture par **TP** (gain plafonné) |
| SL < prix < TP | **aucune fermeture** (garde-fou) |

Les seuils sont inclusifs ; le SL est évalué en premier (prudence côté perte en
cas de données incohérentes). Le résultat est explicable :
`{ closed, reason: 'sl' | 'tp' | 'none', closedAt }`.

## Fermeture automatique

- La fermeture est **automatique** dès qu'un seuil est atteint.
- En v1.0.0, aucune exécution n'existe (`executionAllowed: false`) : ces
  fonctions sont pures, déterministes, sans réseau ni ordre — le contrat de
  fermeture s'activera uniquement dans un environnement d'exécution
  explicitement autorisé.

## Garde-fous

- Aucune fermeture en dehors des seuils SL/TP (prix entre SL et TP).
- Entrées invalides → aucune fermeture (fail-closed).
- SL prioritaire si les deux seuils sont dépassés simultanément.
- Les fonctions restent dans le Risk Engine (déterministe, local, paper-ready) :
  aucun timer, aucun scheduler, aucun réseau.

## Affichage (Dashboard temps réel)

- `TradesPanel` : colonnes SL/TP par trade, calculées par le Risk Engine
  (fixtures de démo illustrées avec un prix d'entrée synthétique — SL 98 / TP 104).
- `PerformancePanel` : métriques « Fermés par SL » et « Fermés par TP »
  (contrat : 0 en v1.0.0, masquées pour viewer).
- Rôles : God Mode accès complet ; Super-Admin/Pro partiel ; Trader/Viewer
  limité (masqué).

## Références

- `src/risk/engine.ts` (`computeSlTpLevels`, `monitorSlTp`)
- `src/components/TradesPanel.tsx`, `src/components/PerformancePanel.tsx`
- Tests : `tests/sl-tp.test.ts`
