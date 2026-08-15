# Sprint 09 — Moteur de sélection dynamique des opportunités

**Projet :** SwiftHelper Clean
**Version cible :** `v0.4.0` (fondation paper-only)
**Branche :** `main`
**Statut :** moteur interne déterministe, paper-only, **live désactivé**

## Objectif

Construit **au-dessus** du socle déterministe Swift Sentinel (non remplacé), ce module
surveille un univers d'environ 30 paires et sélectionne uniquement les meilleurs couples
paire-stratégie lorsqu'une opportunité propre existe, sans jamais exécuter d'ordre.

Aucun « faux TAO » n'est créé : le module est un pipeline interne, pur et explicable.

## Pipeline

```
30 paires surveillées
  → filtrage qualité/liquidité
  → indicateurs (EMA, ATR, +DI/-DI, ADX, breakout, momentum, volume)
  → régime (réutilise detectRegime du socle)
  → détection LONG/SHORT
  → scoring composite /100
  → risk gate
  → sélection dynamique
  → décision paper-long / paper-short / no-trade
```

## Fichiers créés

- `src/selector/types.ts`
- `src/selector/constants.ts`
- `src/selector/indicators.ts`
- `src/selector/scoring.ts`
- `src/selector/risk-gate.ts`
- `src/selector/position.ts`
- `src/selector/engine.ts`
- `src/data/demo-universe.ts`
- `tests/selector.test.ts`

Le socle `src/sentinel/` et les fichiers existants ne sont **pas modifiés**.

## Score composite sur 100

| Composante | Poids |
| --- | ---: |
| qualité de tendance | 30 |
| adéquation de volatilité | 20 |
| santé du volume | 15 |
| couverture des frais | 20 |
| liquidité | 10 |
| alignement du régime | 5 |

Valeurs par défaut : score minimal tradable **40**, **2 à 6** opportunités normalement
actives, maximum configurable **8** (`hardMaxActive`), les autres restent en **WATCH**
ou **FROZEN**.

## Détection LONG / SHORT

- **LONG** : direction haussière + (breakout haussier ou momentum positif) + EMA
  cohérentes + `+DI > -DI` + volume confirmé.
- **SHORT** : direction baissière + (breakout baissier ou momentum négatif) + EMA
  cohérentes + `-DI > +DI` + volume confirmé.

## NO_TRADE (risk gate)

`NO_TRADE` est obligatoire si : marché ranging/quiet/contradictoire, volatilité
excessive, frais non couverts, liquidité insuffisante, données insuffisantes, score
inférieur au seuil, drawdown trop important, perte journalière dépassée, kill-switch
actif, ou absence de stop-loss valide.

Le kill-switch est **actif par défaut** : aucune sélection n'est possible tant qu'il
n'est pas explicitement relâché (toujours en paper-only).

## Gestion de position

- SL créé avant toute entrée (ATR-based) ;
- TP fixe (`risk:reward`) ou ATR-based ;
- break-even possible ;
- trailing stop possible ;
- sortie partielle ou totale ;
- sortie sur invalidation du signal ;
- sortie sur changement de régime défavorable ;
- cooldown après sortie ou perte ;
- interdiction du martingale (taille jamais augmentée après perte).

## Décision explicable

Chaque décision retourne : symbole, direction, stratégie, score, régime, SL, TP, risque,
raisons d'acceptation et raisons de rejet des autres candidats. `executionAllowed` est
toujours `false` (type littéral).

## Interface learner future

`LearnerSignal` (probabilité + confiance) est prévu à titre **informatif uniquement** :
un learner ne pourra **jamais** contourner le risk gate.

## Constantes de fondation (toutes « à valider »)

Toutes les périodes (`EMA 10/21/50`, `DI 14`, `ATR 14`, `momentum 10`, `breakout 20`),
pondérations et seuils (`minScore 40`, `maxActive 6`, `hardMaxActive 8`, `SL 1.5 ATR`,
`TP 2.5 ATR`, `frais 2x`, `liquidité 0.3`, `drawdown 10 %`, `perte journalière 5 %`)
sont des défauts **transparents et non propriétaires**, marqués « à valider ». Aucune
formule secrète, aucun secret, aucune clé, aucune donnée réelle.

## Garde-fous

- aucune connexion broker ;
- aucun ordre réel ;
- aucun scheduler, ML ni notification activé ;
- aucun paramètre sensible exposé ;
- règles de sécurité et RBAC inchangées ;
- `isolate/` inchangé.

## Tests

`tests/selector.test.ts` couvre : sélection, non-trading (kill-switch, liquidité, frais,
données insuffisantes, volatilité excessive, drawdown, perte journalière, score), SL/TP,
invalidation, cooldown, symétrie LONG/SHORT et interdiction du martingale.

## Vérifications

- TypeScript : `bun tsc -b --noEmit`
- Lint du projet (script `lint` = typecheck ; ESLint non configuré)
- Tests : `bun test`
- Build : `bun run build`
