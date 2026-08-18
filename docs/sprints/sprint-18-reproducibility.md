# Sprint 18 — Reproductibilité locale : tests de déterminisme et statut documenté

**Projet :** SwiftHelper Clean
**Référence publiée :** `v0.11.0` → commit `879962dfda94d26b5d7c77b7cd102d60af90b8f1` (Sprint 17)
**Branche de référence :** `main`
**Date :** 18 août 2026
**Statut :** Renforcement de reproductibilité locale par tests — **aucune capacité fonctionnelle ajoutée**

---

## 1. Contexte et état initial

- Sprint 17 clôturé et publié : `origin/main` = `v0.11.0^{}` = `879962df` ;
- `package.json.version` = `0.11.0`, aligné sur le tag annoté `v0.11.0` (test statique en état `aligned`) ;
- référence de tests avant Sprint 18 : **447 tests / 0 fail / 1 791 assertions / 20 fichiers** (état « aligned » réel, tag `v0.11.0` présent localement) ;
- `docs/sprints/sprint-14-release-candidate.md` §11 indiquait la reproductibilité « ✅ en partie / ⏳ à compléter » ;
- le Sprint 18 (Phase 3A) a ajouté trois tests de propriété de déterminisme ; ce document en fixe le statut factuel par axe ;
- `isolate/` reste non suivi, hors périmètre absolu — jamais ouvert, modifié, stagé ou publié.

## 2. Objectif et périmètre

Fermer concrètement le point « reproductibilité en partie » du RC §11 en prouvant, par égalité stricte et immuabilité des entrées, le déterminisme local des trois moteurs Sentinel, Selector et Risk — sans build, sans réseau, sans persistance, sans dépendance additionnelle et sans changement métier.

Périmètre strictement limité aux tests :

- `tests/sentinel.test.ts` ;
- `tests/selector.test.ts` ;
- `tests/risk.test.ts`.

Aucun fichier de `src/`, `package.json`, `bun.lock` ou de configuration n'a été modifié.

## 3. Cinq axes de reproductibilité

### 3.1 Reproductibilité d'unité — ✅ renforcée au Sprint 18

- Sentinel, Selector et Risk disposent désormais chacun d'un test dédié « mêmes entrées → mêmes sorties » ;
- comparaison structurelle stricte (`toEqual`) entre deux appels identiques ;
- immuabilité des entrées prouvée par `JSON.stringify(entrée)` inchangé après les deux appels ;
- `executionAllowed` reste `false` sur toutes les sorties vérifiées.

### 3.2 Reproductibilité de pipeline — ✅ partiellement couverte

- `tests/pipeline-replay.test.ts` couvre déjà la double exécution de Sentinel → Selector → Risk → Paper → ML shadow → authority gate avec des entrées identiques produisant des sorties identiques ;
- couverture réelle : chemin canonique et fixtures synthétiques ;
- limite : pas de contrat universel de replay sur toutes les configurations possibles.

### 3.3 Reproductibilité de build — ⏳ non vérifiée dans ce Sprint

- typecheck (`bun tsc -b --noEmit`), lint (`bun run lint`) et tests (`bun test`) sont reproductibles à l'échelle du dépôt ;
- le build de production (`bun run build`) n'est **pas** vérifié dans ce Sprint ;
- aucune affirmation de byte-stabilité de `dist/`.

### 3.4 Reproductibilité de dépendances — ⏳ verrou local seulement

- `bun.lock` reste byte-identique ;
- aucune dépendance ajoutée, mise à jour, supprimée ou installée ;
- la revue complète versions / vulnérabilités / licences reste ouverte, à traiter séparément.

### 3.5 Reproductibilité d'artefacts — ⏳ non vérifiée

- aucun build ou déploiement exécuté dans ce Sprint ;
- aucune affirmation de reproductibilité de `dist/`.

## 4. Tests de propriété ajoutés (Phase 3A)

| Fichier | Test ajouté | Propriété prouvée |
| --- | --- | --- |
| `tests/sentinel.test.ts` | `Swift Sentinel — déterminisme (propriété)` → deux appels identiques à `analyzeMarket` | égalité structurelle + immuabilité de l'entrée, `executionAllowed === false` |
| `tests/selector.test.ts` | `moteur de sélection — déterminisme (propriété)` → deux appels identiques à `runEngine` | égalité structurelle + immuabilité de l'univers, `executionAllowed === false` |
| `tests/risk.test.ts` | `Risk Engine — déterminisme (propriété)` → deux appels identiques à `evaluateRisk` | égalité structurelle + immuabilité de la décision et du compte, `executionAllowed === false` |

- Fixtures et helpers existants uniquement : `snapshot('s1', 'DEMO-ALPHA/SYN', bullish)` ; `item('BULL', rising(), …)` / `item('BEAR', falling(), …)` ; `decision()`, `accountState()`, `marketContext = { feeRate: 0.001 }`, `fullConfig` ;
- aucun `Date.now()`, `Math.random()`, écriture, réseau, shell, spawn, timer, dépendance ou fixture nouvelle ;
- intitulés français, `bun:test`, timestamps de fixtures en UTC fixes.

## 5. Compteurs avant / après

| Indicateur | Avant (référence aligned) | Après |
| --- | --- | --- |
| Tests | 447 | **450** |
| Échecs | 0 | **0** |
| Assertions | 1 791 | **1 826** |
| Fichiers de tests | 20 | **20** |

Écart : **+3 tests, +35 assertions**, répartis uniquement sur les trois fichiers autorisés (Sentinel 13, Selector 10, Risk 12 assertions).

## 6. Garde-fous préservés

- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto souverains ; RBAC et ControlledDemo non assouplis ;
- tests locaux, déterministes, sans écriture, réseau, horloge ni aléa ;
- aucun broker, ordre, live, scheduler, worker, notification/export ou ML décisionnel ;
- `bun.lock` byte-identique ; `src/` inchangé ; aucune dépendance modifiée.

## 7. Exclusions absolues

- `isolate/` : non suivi, jamais ouvert, modifié, stagé ou publié ;
- `src/`, `package.json`, `bun.lock`, configuration, dépendances, README et fichiers publics : aucun changement ;
- les trois tests déjà modifiés en Phase 3A ne sont pas modifiés dans cette phase documentaire ;
- aucun commit, tag, push, branche, Pull Request, release ou déploiement effectué sans confirmation distincte.

## 8. Restauration non destructive

Retour à la référence publiée `v0.11.0` / `879962df` :

- `git fetch origin` + vérification de `git status` (aucun travail local non commité à préserver) ;
- `git checkout --detach v0.11.0` (ou branche de hotfix depuis le tag) ;
- `bun install --frozen-lockfile` ; `bun tsc -b --noEmit` ; `bun test` ; `bun run lint` ;
- vérification : `git status` propre, `isolate/` intact, aucun fichier des sprints fermés supprimé ;
- interdiction de réécriture d'historique (`reset --hard`, `rebase`, amend, force-push).

## 9. Limites ouvertes factuelles

- build de production non vérifié dans ce Sprint ; aucune byte-stabilité de `dist/` affirmée ;
- pas de contrat universel de replay sur toutes les configurations du pipeline ;
- revue complète des dépendances (versions, vulnérabilités, licences) toujours ouverte ;
- reproductibilité d'artefacts non vérifiée (aucun build/déploiement exécuté).

## 10. Go/No-Go

**Go** (conditions satisfaites) : `bun tsc -b --noEmit`, `bun run lint`, `bun test` (450 / 0 / 1 826 / 20 fichiers) et `bun test tests/rc-guardrails.test.ts` (13 / 0 / 41) verts ; trois tests de déterminisme ajoutés avec égalité stricte + immuabilité ; `src/` et `bun.lock` inchangés ; `git diff --check` propre ; `isolate/` exclu.

**No-Go** : modification hors des six fichiers autorisés (les trois tests + les trois documents de cette phase), modification de `src/`, `package.json` ou `bun.lock`, toute documentation affirmant une reproductibilité de build/dépendances/artefacts non prouvée, tout échec de validation, `isolate/` touché.

**Rappel permanent : le Sprint 18 ne produit aucun Go live, Go trading réel, Go broker ni Go déploiement.**
