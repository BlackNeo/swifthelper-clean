# Sprint 14 — Sécurité, Exploitation, Audit et Release Candidate

**Projet :** SwiftHelper Clean
**Version cible :** `v0.9.0` suggérée par la séquence (S12 → v0.7.0, S13 → v0.8.0) — **non confirmée**, à valider
**Branche de référence :** `main`
**Commit Sprint 13 :** `71cc8d6e15ed02bf0599615cc4064dbca267c05b`
**Tag annoté :** `v0.8.0` → pointe sur `71cc8d6` (vérifié)
**Date de référence :** 16 août 2026
**Statut :** Préparation RC — **aucune implémentation, aucune activation**

**Contexte :**
- Sprint 13 `v0.8.0` clôturé, taggé et synchronisé sur `origin/main` ;
- branche `main`, `ahead = 0`, `behind = 0` ;
- Sprint 14 : Phases 1 (cartographie), 2 (audit sécurité), 3 (pré-RC) et 4 (documentation RC + tests de garde-fous) ;
- quatrième prototype depuis Lovable ;
- le live trading reste **interdit** ; aucun ordre réel ne doit être possible ;
- aucun broker, aucun appel réseau supplémentaire ;
- scheduler, worker, notifications et exports restent **désactivés par défaut** ;
- le Machine Learner reste **contrôlé** (disabled / shadow) et jamais décisionnel ;
- le kill-switch reste **actif par défaut** ; le Risk Engine et le veto restent **souverains** ;
- `executionAllowed` reste **false** ; RBAC, ControlledDemo et `isolate/` restent **inchangés**.

> **Ce document prépare la revue de sécurité, l'exploitation, l'audit et le
> Go/No-Go du Release Candidate. Il n'active rien.** Les seuls fichiers créés
> ou modifiés par le Sprint 14 sont : `docs/sprints/sprint-14-release-candidate.md`
> et `tests/rc-guardrails.test.ts`.

---

## Légende des statuts

| Statut | Signification |
| --- | --- |
| ✅ **Confirmé** | État vérifié dans le dépôt actuel (code, test ou audit) |
| ⏳ **À valider** | Décision requise avant tout Go/No-Go |
| 🚫 **Hors périmètre** | Interdit pour ce sprint ; ne doit pas être introduit |
| 🔴 **Bloquant Go/No-Go** | Toute déviation sur ce point bloque le Release Candidate |

---

## 1. Métadonnées

| Champ | Valeur |
| --- | --- |
| Version de référence (clôturée) | `v0.8.0` — Sprint 13 |
| Version cible (RC) | `v0.9.0` — **non confirmée** |
| Branche | `main` |
| Commit Sprint 13 | `71cc8d6e15ed02bf0599615cc4064dbca267c05b` |
| Tag annoté | `v0.8.0` (message : « Sprint 13 — Controlled shadow learner foundation ») |
| Synchronisation | `origin/main...main` = `0 0` |
| Date | 2026-08-16 |
| Périmètre du document | Revue de sécurité, exploitation, audit, rollback, incident, périmètre démo, Go/No-Go — **aucun changement applicatif** |

---

## 2. Cartographie Phase 1 — modules et limites du périmètre

Méthode : inspection seule (`ls`, `read`, `grep`), aucune modification.

| Zone | Chemins | Limite / comportement observé | Statut |
| --- | --- | --- | --- |
| Configuration / env | `src/lib/backend-status.ts`, `src/lib/supabase.ts`, `src/risk/config-registry.ts`, `src/ml/config.ts`, `src/scheduler/types.ts`, `src/worker/types.ts`, `src/notifications/types.ts`, `src/exports/types.ts`, `.env.example` | aucun flag activable ; tout paramètre non confirmé est `null`/`pending` → fail-closed ; Supabase optionnel | ✅ confirmé |
| Garde-fous live/paper/demo | `src/paper/`, `src/domain/demo-controls.ts`, `src/data/demo-controls.ts`, `src/App.tsx` | plan refusé sans plan d'entrée/SL/TP, config pending ou kill-switch ; remplissage simulé ; slippage non validé bloquant ; `executionAllowed: false` | ✅ confirmé |
| Risk Engine et veto | `src/risk/` (engine, guardrails, veto, drawdown-guard, emergency-brake, position-sizing, costs, constants) | 12 garde-fous ; veto prioritaire et collant ; émergency brake (released → armed → tripped) | ✅ confirmé |
| Kill-switch | `src/risk/constants.ts:19` (`killSwitchActive: true`), `src/selector/constants.ts:48` | actif par défaut partout (risk, selector, scheduler, worker, exports) | ✅ confirmé |
| RBAC et ControlledDemo | `src/domain/roles.ts`, `src/domain/permissions.ts`, `src/lib/access-control.ts`, `src/domain/demo-controls.ts` | hiérarchie owner → admin → moderator → member → viewer ; God mode inactif ; demo = synthetic, local-only | ✅ confirmé |
| Scheduler et workers | `src/scheduler/`, `src/worker/` | contrats purs uniquement, `schedulerEnabled: false`, `workerEnabled: false`, aucun timer | ✅ confirmé |
| ML / shadow learner | `src/ml/` (10 modules) | modes disabled/shadow uniquement ; `executionAllowed: false` littéral ; hiérarchie d'autorité encodée et testée | ✅ confirmé |
| Imports réseau | `src/` (scan) | aucun `fetch(`/WebSocket/XHR/EventSource/axios/URL/`node:http|net|dgram|tls` | ✅ confirmé |
| Broker, ordres et execution | `src/` (scan) | aucun SDK broker, aucune primitive d'ordre ; providers demo-readonly désactivés | ✅ confirmé |
| Notifications et exports | `src/notifications/`, `src/exports/` | intention journalisée uniquement ; `notificationsEnabled: false`, `nightlyExportEnabled: false` | ✅ confirmé |
| Audit et journalisation | `src/domain/audit.ts`, `src/ml/event-log.ts`, `src/paper/paper-events.ts` | append-only local ; journal ML sans donnée sensible (10 kinds) | ✅ confirmé |
| Tests existants | `tests/` (19 fichiers) | 416 tests / 1 667 assertions (voir §4) — dont **13 tests RC** (`tests/rc-guardrails.test.ts`) et **114 tests de robustesse Sprint 15** (7 fichiers) | ✅ confirmé |
| Build / typecheck / lint | `package.json` | `build = tsc -b && vite build` ; `lint = tsc -b --noEmit` ; aucun script `test` (découverte `bun test`) | ✅ confirmé |

**Limites du périmètre** : `src/sentinel/`, `src/selector/`, `src/risk/`, `src/paper/`, `src/scheduler/`, `src/worker/`, `src/notifications/`, `src/exports/`, RBAC, ControlledDemo, kill-switch et `isolate/` ne sont **pas modifiés** par le Sprint 14.

---

## 3. Audit sécurité Phase 2 — synthèse des 12 contrôles

Méthode : lecture seule (`grep` + lecture de fichiers), aucune correction, aucune valeur sensible révélée (tout masqué).

| # | Contrôle | Résultat | Sévérité | Statut |
| --- | --- | --- | --- | --- |
| 1 | Secrets / clés codés en dur | 6 occurrences, **toutes des fixtures de tests** (valeurs factices de rejet) + regex de validation anti-secrets ; aucun secret réel | 🔵 info | ✅ conforme |
| 2 | Mots de passe, tokens, credentials | aucun `Authorization`/`Bearer` ; `.env.example` = 2 noms vides, aucune valeur | 🔵 info | ✅ conforme |
| 3 | Emails / identifiants bruts dans les logs | 7 emails, tous dans des fixtures de tests ; aucun `console.*` dans `src/` | 🟢 très faible | ✅ conforme |
| 4 | Exposition frontend | seules des fixtures fictives et des statuts (`not_configured`/`incomplete`/`configured`) ; aucune valeur d'environnement affichée | 🟢 très faible | ✅ conforme |
| 5 | Appels réseau | aucun dans `src/` ; client Supabase créé uniquement si configuré, jamais utilisé | 🟢 très faible | ✅ conforme |
| 6 | Imports broker | aucun SDK ; providers demo-readonly (ids `binance`/`okx` en démo uniquement) | 🟢 très faible | ✅ conforme |
| 7 | Création / envoi d'ordres | aucune primitive d'ordre ; `openPaperPosition`/`planPaperTrade` = paper simulé uniquement | 🟢 très faible | ✅ conforme |
| 8 | Permissions / sessions | RBAC hiérarchique testé ; sessions fictives locales ; aucune écriture distante | 🟢 très faible | ✅ conforme |
| 9 | RBAC | hiérarchie stricte ; god-mode = feature inactive | 🟢 très faible | ✅ conforme |
| 10 | ControlledDemo | safe : demo / synthetic / local-only, garde-fous enforceés | 🟢 très faible | ✅ conforme |
| 11 | Kill-switch | actif par défaut partout | 🟢 très faible | ✅ conforme |
| 12 | Activation live | aucune ; `live` rejeté ; aucun timer | 🟢 très faible | ✅ conforme |

**Verdict Phase 2 : ✅ conforme** — aucun défaut critique, aucune donnée sensible réelle, aucune surface d'exécution. ⏳ À valider avant le RC : inventaire final des chaînes (fait en Phase 3, §4), procédure de rollback (fait en Phase 4, §6), scans durables (faits en Phase 4, `tests/rc-guardrails.test.ts`, §11 du tableau tests).

---

## 4. Pré-RC Phase 3 — état, inventaire frontend, tests, exclusions

### 4.1 État Git

- Branche `main`, `origin/main...main` = `0 0` ; HEAD = `71cc8d6` (Sprint 13) ; tag `v0.8.0` vérifié sur ce commit.
- `git status --short` (Phase 5 finale) : **neuf livrables documentaires/tests attendus** — `docs/sprints/sprint-14-release-candidate.md`, `tests/rc-guardrails.test.ts` (Sprint 14) et `tests/audit.test.ts`, `tests/backend-status.test.ts`, `tests/demo-controls.test.ts`, `tests/paper-events.test.ts`, `tests/pipeline-replay.test.ts`, `tests/providers-registry.test.ts`, `tests/rbac.test.ts` (Sprint 15) — plus `isolate/`, **hors périmètre absolu** : jamais listé comme livrable, jamais modifié, stagé ou supprimé.
- **Aucun fichier suivi modifié** (`git diff` et `git diff --cached` vides) ; rien n'est staged ; aucun commit, tag, push, branche, Pull Request ni déploiement créé.

### 4.2 Inventaire frontend (verdict d'exposition)

Périmètre : `src/App.tsx` + données et libs rendues (`src/data/*`, `src/lib/observation-analysis.ts`, `src/providers/*`, `src/lib/supabase.ts`, `index.html`).

- **Contenu statique** (texte français, `src/App.tsx`) : `statusCopy` (l.26–38), hero et cartes (l.45–83), titres et notes — aucune donnée.
- **Fixtures strictement synthétiques** : `group-alpha`/`group-archive`, `user-001…007`, `session-*`, devise `SYN`, actifs `SYN-ALPHA/BETA/GAMMA`, symboles `DEMO-ALPHA/SYN`, événements d'audit `user-004/006`.
- **Variables d'environnement** : **aucune valeur rendue** — seuls les statuts `not_configured`/`incomplete`/`configured` sont affichés (`src/lib/supabase.ts:3–6` lit les variables, `src/App.tsx:23` n'importe que le statut).
- **Vérifications négatives** : aucun email réel, aucun identifiant réel, aucune clé, aucun token, **zéro URL** dans `src/`, aucun `console.*`, aucun `process.*`.

**Verdict : ✅ conforme** — l'interface n'expose que des fixtures fictives, du texte statique et des statuts techniques. Rien de sensible, rien d'infrastructure.

### 4.3 Résultats de tests (Phase 3, re-exécutés en Phase 4)

| Commande | Résultat |
| --- | --- |
| `bun tsc -b --noEmit` | ✅ exit 0 (Phase 3 et Phase 4) |
| `bun run lint` | ✅ exit 0 (Phase 3 et Phase 4) |
| `bun test` | ✅ Phase 3 : 289 pass / 0 fail → **Phase 5 finale : 416 pass / 0 fail / 1 667 assertions, 19 fichiers** |
| `bun test tests/rc-guardrails.test.ts` | ✅ 13 pass / 0 fail / 41 assertions (Sprint 14) |
| `bun test` (7 fichiers Sprint 15) | ✅ 114 pass / 0 fail / 400 assertions — RBAC, ControlledDemo, audit, backend, providers, paper events, pipeline replay |
| `bun run build` | ✅ exit 0 (dernier contrôle avant Phase 4) |
| `git diff --check` | ✅ exit 0 — aucun espace blanc de fin de ligne |
| `git status --short` | ✅ uniquement les 9 livrables attendus (2 Sprint 14 + 7 Sprint 15) et `isolate/` hors périmètre — aucun fichier suivi modifié |

### 4.4 Exclusions

- `isolate/` : non suivi, **jamais** inclus, jamais touché.
- `dist/`, `node_modules/`, `.git/` : hors scans et hors périmètre.
- `tests/` : fixtures de tests (secrets factices de rejet) — non scannées par `tests/rc-guardrails.test.ts` (périmètre `src/` uniquement).

### 4.5 Consolidation Sprint 15 (tests de robustesse)

- **Sept nouveaux fichiers de tests** (Phase 3) : `tests/rbac.test.ts`, `tests/demo-controls.test.ts`, `tests/audit.test.ts`, `tests/backend-status.test.ts`, `tests/providers-registry.test.ts`, `tests/paper-events.test.ts`, `tests/pipeline-replay.test.ts` — **114 tests / 400 assertions** ;
- **test de pipeline déterministe complet** : Sentinel → Selector → Risk → Paper → ML shadow → authority gate, deux exécutions à entrées strictement identiques → sorties identiques ; `executionAllowed: false` sur toutes les sorties ; kill-switch et veto vérifiés ; rejet des données `live` ; absence de look-ahead ;
- **`src/` inchangé** : aucun module applicatif, flag, constante ni contrat modifié (vérifié par `git diff --stat src/` vide) ;
- **aucune capacité live ou exécutoire ajoutée** : les 7 fichiers sont locaux, déterministes, sans écriture, sans réseau, sans horloge ni aléa ; les scans durables (`tests/rc-guardrails.test.ts`) restent verts.

**Limites observées au Sprint 15 — résolues au Sprint 16 (durcissement non exécutoire) :**
- `demo.status` est désormais évalué par `isControlledDemoSafe` : seul `status === 'ready'` est sûr, toute autre valeur (absente, null, inconnue, `stopped`) est fail-closed — `src/domain/demo-controls.ts`, vérifié dans `tests/demo-controls.test.ts` (14 tests) ;
- `occurredAt` et le `type` sont désormais validés au runtime dans `createPaperEvent` via `validatePaperEventInput` (issues `invalid-type` / `missing-date` / `invalid-date`, retour `PaperEvent | null`, sans exception ni génération de date) — `src/paper/paper-events.ts`, vérifié dans `tests/paper-events.test.ts` (23 tests) ;
- référence complète : `docs/sprints/sprint-16-hardening.md`.

**Sujet de gouvernance — résolu au Sprint 17 :**
- l'écart `package.json` (`0.1.0`) versus tags de release a été traité par le Sprint 17 : version de clôture visée **`0.11.0`** (futur tag annoté `v0.11.0`, non encore créé), règle stricte `package.json.version ===` dernier tag SemVer `vX.Y.Z` local sans préfixe `v`, et fenêtre de clôture pré-tag explicitement déclarée dans le test statique (statut `pending-release`, prochain patch/minor uniquement, divergence arbitraire fail-closed) — référence : `docs/sprints/sprint-17-versioning.md`, vérifié par `tests/version-metadata.test.ts`.

---

## 5. Inventaire des variables d'environnement

| Variable | Usage | Obligatoire | Règle de non-exposition |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | URL du projet Supabase, lue dans `src/lib/supabase.ts` pour créer le client optionnel | **Non** (facultatif) — l'application démarre sans ; le statut `not_configured`/`incomplete` est affiché | jamais affichée, jamais commitée, jamais journalisée ; `.env.example` contient uniquement le **nom**, sans valeur |
| `VITE_SUPABASE_ANON_KEY` | Clé anon Supabase, lue dans `src/lib/supabase.ts` ; les deux variables doivent être valides ensemble, sinon aucun client n'est créé | **Non** (facultatif) | jamais affichée, jamais commitée, jamais journalisée ; `.env.example` contient uniquement le **nom**, sans valeur |

Règles communes :
- aucun exemple de valeur réelle n'apparaît dans ce document ni dans le dépôt ;
- le client Supabase n'est créé que si les deux variables sont présentes **et** l'URL valide (`https:`) ; aucun appel réseau n'est effectué (client inutilisé) ;
- toute variable d'environnement réelle doit être fournie via l'interface de gestion des clés de l'environnement d'hébergement, jamais dans Git.

---

## 6. Procédure de rollback documentaire

1. **Autorité de décision humaine** : toute restauration nécessite une confirmation explicite du Product Conceptor ; aucun rollback automatique.
2. **Point de restauration par tag annoté** : chaque version clôturée porte un tag annoté sur `main` (S13 → `v0.8.0` → `71cc8d6`). Un RC futur devra être taggé de la même façon avant d'être considéré comme restauratable.
3. **Étapes atomiques et non destructrices** :
   - `git fetch origin` puis vérification de `git status` (aucun travail local non commité à préserver) ;
   - `git checkout --detach <tag>` (ou branche de hotfix depuis le tag) ;
   - `bun install --frozen-lockfile` ;
   - `bun tsc -b --noEmit` ;
   - `bun test` (dont `tests/rc-guardrails.test.ts`) ;
   - `bun run build` ;
   - vérification des invariants de garde-fous (kill-switch actif, `executionAllowed: false`, modes ML sans live).
4. **Vérifications après restauration** : `git status` propre, `git diff` vide par rapport au tag, les 4 commandes vertes, `isolate/` intact, aucun fichier des sprints fermés supprimé.
5. **Interdiction de réécriture d'historique** : aucun `reset --hard`, `rebase`, amend ou force-push sur l'historique partagé.
6. **`isolate/` préservé** : jamais supprimé, jamais restauré, jamais inclus dans un artefact.
7. **Aucun rollback automatique** : la restauration est déclenchée uniquement sur décision humaine ; le rollback logique du registre de modèles ML (`src/ml/model-registry.ts`, statut `rolled-back`) est distinct et reste manuel.

---

## 7. Procédure d'incident

1. **Constat** : anomalie détectée (interface, tests, scan, journal) — horodatage contrôlé, description factuelle, sans donnée sensible.
2. **Arrêt manuel / maintien du kill-switch** : arrêt immédiat du démonstrateur depuis l'interface (ControlledDemo) ; le kill-switch reste actif par défaut et n'est jamais désactivé pendant un incident.
3. **Diagnostic** : déterminer la zone (frontend, fixtures, paper, ML shadow, Risk) ; ne jamais contourner Risk Engine, veto ou emergency brake.
4. **Journalisation** : consigner dans le journal d'audit local et/ou le journal d'événements ML (kinds autorisés), sans donnée sensible.
5. **Escalade** : remonter au Product Conceptor avec éléments factuels ; aucune décision d'activation sans validation explicite.
6. **Post-mortem** : cause racine, impact, correctifs documentaires ou de tests proposés (Phase 4), leçons ; intégration au document RC si pertinent.
7. **Aucune action live** : un incident ne peut en aucun cas déboucher sur une exécution réelle, un ordre, un broker, un réseau ou une activation scheduler/worker/ML décisionnel.

---

## 8. Périmètre ControlledDemo RC

| Élément | Valeur | Référence |
| --- | --- | --- |
| Mode | `demo` | `src/data/demo-controls.ts` |
| Données | `synthetic` — fixtures fictives uniquement | `src/data/demo-groups.ts`, `demo-observations.ts`, `demo-portfolio.ts`, `demo-controls.ts`, `demo-universe.ts` |
| Persistance | `local-only` — aucune persistance métier, rien envoyé vers Supabase | `src/domain/demo-controls.ts` |
| Fixtures autorisées | groupes (`group-alpha`, `group-archive`), sessions (`session-demo-active`…), observations (`observation-valid-001`…), portefeuille virtuel (`SYN-*`), audit démo, providers démo (`DEMO-*`) | `src/data/*` |
| Aucune donnée fournisseur réelle | aucun compte, aucune clé, aucun solde réel ; providers candidats `disabled`, source `demo` | `src/providers/` |
| Garde-fous enforceés | données synthétiques, flux sans écriture externe, observation uniquement, arrêt manuel, aucune persistance métier | `controlledDemo.guardrails` (5) |
| Features inactives | trading et ordres, providers/exchange, scheduler et worker, ML décisionnel, God mode, authentification réelle | `controlledDemo.inactiveFeatures` (6) |

Le RC présente le démonstrateur **exactement dans cet état** : rien de plus, rien d'activé.

---

## 9. Go/No-Go

### 9.1 Conditions satisfaites (✅)

- Sprint 13 `v0.8.0` clôturé, taggé et synchronisé ; branche `main` synchrone ;
- audit sécurité Phase 2 conforme (12/12 contrôles) ;
- pré-RC Phase 3 conforme (état Git, inventaire frontend, exclusions) ;
- `bun tsc -b --noEmit`, `bun run lint`, `bun test` verts ; `bun run build` vert (dernier contrôle) ;
- scans durables écrits et verts : `tests/rc-guardrails.test.ts` (13 tests : secrets, réseau, SDK broker, ordres, live/automatisation, invariants) ;
- procédure de rollback documentée (§6) ; procédure d'incident documentée (§7) ;
- inventaire des variables d'environnement documenté (§5) ;
- les 15 garde-fous obligatoires confirmés (tableau §10).

### 9.2 Conditions restantes — statut consolidé (Sprints 17–20)

| Condition | Statut | Résolution / référence |
| --- | --- | --- |
| Nommage de version | ✅ résolu | `v0.11.2` actuel (Sprint 19) ; prochaine release `v0.11.3` (patch) ou `v0.12.0` (minor) = décision humaine (§checklist) |
| Revue des dépendances | ✅ résolu (inventaire + politique) | `docs/sprints/sprint-19-dependencies.md` ; ⏳ licences/CVE restent non attestées localement |
| Version explicite des stratégies/constantes | ✅ documenté | voir ci-dessous |
| Format d'audit consolidé | ✅ documenté | voir ci-dessous |
| Périmètre démo exact du RC | ✅ documenté (périmètre) | durée et fixtures présentées = décision humaine hors code |
| Responsable Go/No-Go + trace écrite | ⏳ décision humaine | trace = document « prêt pour release » (Phase 3) + commit/tag (Phase 4) |

**Stratégies et constantes Sentinel/Selector** : les constantes et stratégies sont localisées dans `src/` — `src/sentinel/analyze.ts`, `src/sentinel/regime-detector.ts`, `src/sentinel/opportunity-classifier.ts`, `src/selector/engine.ts`, `src/selector/scoring.ts`, `src/selector/indicators.ts`, `src/selector/constants.ts`, `src/risk/constants.ts`. Toute modification de ces fichiers implique, selon la gouvernance Sprint 17, un nouveau tag annoté et un réalignement de `package.json.version` (vérifié par `tests/version-metadata.test.ts`).

**Format d'audit consolidé** : la corrélation est `snapshot.id` → analyse (`MarketAnalysis.snapshotId`) → décision Selector → décision Risk → paper (plans/positions) → ML shadow → authority gate. Les identifiants paper sont déterministes (FNV-1a 32 bits, `deterministicId`/`deterministicPlanId` dans `src/paper/identifiers.ts`), sans aléa ni horloge, donc traçables et reproductibles. Le format est stable à état de source gelé et peut évoluer : chaque évolution est versionnée par un tag annoté.

**Périmètre démo exact du RC** : la démo est strictement `synthetic` (symboles `DEMO-ALPHA/SYN`, `DEMO-BETA/SYN`, actifs `SYN-*`), `paper-trading` uniquement, `executionAllowed: false` partout, sans ordre réel, sans broker, sans réseau. La durée et les fixtures exactement présentées restent une décision humaine hors code.

**Responsable Go/No-Go et trace écrite** : la décision de release est strictement humaine. Sa trace écrite est constituée (1) d'un document « prêt pour release » (Sprint 20, Phase 3) et (2) d'un commit + tag annoté de clôture (Sprint 20, Phase 4).

### 9.3 NO-GO permanent (🚫 — aucune déviation possible)

- trading réel et passage live ;
- ordres réels, brokers, clés API d'exchange ;
- tout appel réseau supplémentaire ;
- activation du scheduler, du worker, des notifications ou des exports nightly ;
- activation d'un ML décisionnel (paper-assisted / controlled-review non démarrés) ;
- modification d'un flag, d'une constante de risque ou d'une stratégie ;
- modification de RBAC, ControlledDemo, kill-switch ou `isolate/` ;
- ajout de dépendances sans justification ;
- sauvegarde / restauration automatiques ;
- déploiement de production ;
- aucun Go live, trading réel, broker, ordre, réseau, scheduler/worker ou ML décisionnel ; la clôture Git et le tag restent soumis à une décision humaine explicite.

---

## 10. Garde-fous obligatoires

| Garde-fou | Statut | Référence |
| --- | --- | --- |
| Live interdit | 🔴 **Bloquant Go/No-Go** | interdit ; aucun chemin vers une exécution réelle ; scan RC (`liveTrading`…) |
| Aucun ordre réel | 🔴 **Bloquant Go/No-Go** | aucune primitive d'ordre ; scan RC (catégorie ordres) |
| Broker absent | 🔴 **Bloquant Go/No-Go** | aucun SDK broker importé ; scan RC (catégorie SDK) |
| kill-switch actif | 🔴 **Bloquant Go/No-Go** | `DEFAULT_RISK_CONFIG.killSwitchActive = true` (S10) ; invariant RC |
| Risk Engine souverain | 🔴 **Bloquant Go/No-Go** | no-trade → aucun plan acceptable (S10, S13) |
| Veto souverain | 🔴 **Bloquant Go/No-Go** | le ML ne peut pas supprimer/contourner un veto (S13) |
| `executionAllowed: false` | 🔴 **Bloquant Go/No-Go** | littéral `false` sur toutes les sorties ; aucun `true` (invariant RC) |
| ML contrôlé uniquement | 🔴 **Bloquant Go/No-Go** | disabled/shadow uniquement ; modes sans `live` (invariant RC) |
| Scheduler désactivé | ✅ **Confirmé** | `schedulerEnabled: false` (S11) ; aucun timer (scan RC) |
| Worker désactivé | ✅ **Confirmé** | `workerEnabled: false` (S11) |
| Notifications désactivées | ✅ **Confirmé** | `notificationsEnabled: false` (S11) |
| Exports nightly désactivés | ✅ **Confirmé** | `nightlyExportEnabled: false` (S11) |
| RBAC inchangé | ✅ **Confirmé** | `src/domain/`, `src/lib/access-control.ts` |
| ControlledDemo inchangé | ✅ **Confirmé** | `src/domain/demo-controls.ts`, périmètre §8 |
| `isolate/` inchangé et exclu | ✅ **Confirmé** | non suivi, jamais inclus |

---

## 11. Tests prévus et couverture

| Test prévu | Périmètre | Statut |
| --- | --- | --- |
| Scan secrets | `src/` — `tests/rc-guardrails.test.ts` | ✅ écrit et vert (Phase 4) |
| Scan réseau | `src/` — fetch, WebSocket, XHR, axios, URL, `node:*` | ✅ écrit et vert (Phase 4) |
| Scan broker / ordre | `src/` — SDKs, primitives d'ordre | ✅ écrit et vert (Phase 4) |
| Scan live / automatisation | `src/` — liveTrading, timers, cron, aléa | ✅ écrit et vert (Phase 4) |
| Invariants de sécurité | kill-switch, flags, `executionAllowed`, rejet `live`, wrappers demo | ✅ écrit et vert (Phase 4) |
| RBAC | permissions, hiérarchie des rôles | ✅ couvert par `tests/rbac.test.ts` (**31 tests**, Sprint 15) — couverture complétée **après** le Sprint 14 |
| ControlledDemo | garde-fous, arrêt manuel, features inactives | ✅ couvert par `tests/demo-controls.test.ts` (**11 tests**, Sprint 15) — couverture complétée **après** le Sprint 14 |
| kill-switch | actif par défaut, bloque tout | ✅ déjà couvert |
| Risk Engine | drawdown, perte journalière, SL/TP, sizing, coûts | ✅ déjà couvert |
| Veto | prioritaire, collant, non contournable | ✅ déjà couvert |
| Paper pipeline | plans, positions simulées, SL/TP, PnL, déterminisme | ✅ déjà couvert |
| ML authority | hiérarchie kill-switch → … → ML, interdictions absolues | ✅ déjà couvert |
| Absence de look-ahead | paper et ML | ✅ déjà couvert |
| Reproductibilité | replay paper, ML déterministe, build | unité : ✅ renforcée au Sprint 18 ; pipeline : ✅ partiellement couverte ; build : ✅ vérifiée au Sprint 19 (byte-stable localement) ; dépendances : ✅ inventaire + politique formalisés (Sprint 19) ; artefacts : ✅ checksum stable localement (Sprint 19) |
| Rollback | procédure documentée (§6) + rollback logique ML | ✅ documenté / rollback logique testé |
| Build | `bun run build` statique reproductible | ✅ dernier contrôle vert |
| Typecheck | `bun tsc -b --noEmit` | ✅ vert |
| Lint | `bun run lint` | ✅ vert |

**Statut de reproductibilité par axe (Sprint 18 → Sprint 19 — statut final Sprint 20)** — références : `docs/sprints/sprint-18-reproducibility.md`, `docs/sprints/sprint-19-dependencies.md`, `docs/sprints/sprint-19-build-artifacts.md` :

- **unité** : ✅ renforcée au Sprint 18 — tests de déterminisme « mêmes entrées → mêmes sorties » + immuabilité des entrées dans `tests/sentinel.test.ts`, `tests/selector.test.ts` et `tests/risk.test.ts` ;
- **pipeline** : ✅ partiellement couverte — double exécution Sentinel → Selector → Risk → Paper → ML → authority gate dans `tests/pipeline-replay.test.ts` (chemin canonique et fixtures synthétiques) ;
- **build** : ✅ vérifiée au Sprint 19 — deux builds successifs de `bun run build`, `dist/` byte-identique ; limite : cross-environnement non testé ;
- **dépendances** : ✅ inventaire + politique formalisés (Sprint 19) ; limite : licences/CVE non attestables localement (réseau requis) ;
- **artefacts** : ✅ checksum SHA-256 stable localement (Sprint 19) ; limite : à recalculer à chaque changement de source, cross-environnement non testé.

---

## Hors périmètre du Sprint 14

Sont **explicitement exclus** (rappel, identique au §9.3) : trading réel, ordres réels, brokers, clés API d'exchange, appel réseau supplémentaire, activation scheduler/worker/notifications/exports nightly, ML décisionnel, modification de flag/constante/stratégie, modification de RBAC/ControlledDemo/kill-switch/`isolate/`, ajout de dépendances, sauvegarde/restauration automatiques, déploiement de production ; la clôture Git et le tag restent soumis à une décision humaine explicite.

---

## Conclusion

Le Sprint 14 est une **préparation de Release Candidate** : revue de sécurité,
exploitation, audit, rollback, incident et cadre Go/No-Go, sans aucune activation.
La seule production de code est le test durable de garde-fous
`tests/rc-guardrails.test.ts` (lecture seule, déterministe, sans écriture), qui
rend les interdictions vérifiables à chaque exécution de `bun test`. Le RC reste
un prototype **observe-only / paper-only**, fail-closed, avec le kill-switch, le
Risk Engine et le veto souverains, le ML strictement contrôlé et
`executionAllowed: false`. Toute valeur non confirmée reste `pending`/« à valider »
et toute déviation sur un garde-fou bloquant interdit le Go/No-Go.
