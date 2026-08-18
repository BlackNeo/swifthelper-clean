# SwiftHelper Clean — Roadmap officielle vers 1.0.0

**Projet :** SwiftHelper Clean
**Branche de référence :** `main`
**Product Conceptor :** utilisateur
**Product Architect :** assistant
**Ingénieur en création du système IA Quant :** Freebuff

## 1. Finalité de la roadmap

La version `1.0.0` représente un socle techniquement prêt, testé, audité et soumis à une décision humaine explicite pour un éventuel trading réel supervisé.

`1.0.0` **n’active pas automatiquement le trading réel**. Toute autorisation de trading réel nécessite un Go/No-Go humain séparé, explicite et traçable après la validation de l’ensemble des critères de sécurité, de risque, de restauration et d’exploitation.

Tant que cette décision n’a pas été prise, le trading réel est interdit, aucune connexion exchange d’exécution n’est autorisée et aucune automatisation ne peut contourner les garde-fous.

## 2. Règles communes à tous les sprints

Pour chaque sprint, la fermeture doit disposer de :

- code associé au périmètre validé ;
- documentation mise à jour ;
- tests ou vérifications correspondants ;
- build vérifié ;
- état Git vérifié ;
- procédure de restauration ;
- commit de fermeture ;
- tag correspondant.

Le commit et le tag nécessitent toujours une confirmation séparée de l’utilisateur. Aucun sprint futur ne doit être lancé automatiquement par la seule présence de cette roadmap.

Les règles suivantes restent permanentes :

- branche de travail : `main` uniquement ;
- aucune modification de stack sans accord explicite ;
- aucun secret, token, clé API ou fichier `.env` réel dans Git ;
- aucune déduction de comportement historique non documenté ;
- aucune publication, aucun push et aucun déploiement sans autorisation séparée ;
- aucun trading réel avant la décision Go/No-Go humaine postérieure à `v1.0.0` ;
- aucun worker, scheduler ou Machine Learner décisionnel avant les garde-fous et validations prévus ;
- aucune étude provider ne commence avant le Sprint 08 ;
- un seul provider peut être actif à la fois ; les autres restent désactivés ;
- aucune clé provider n’est stockée dans Git ni exposée au frontend ;
- le God mode est séparé des rôles de groupe et ne contourne jamais les garde-fous ;
- toute ambiguïté est une question à poser au Product Conceptor.

## 3. Versions et sprints

### v0.1.1 — Sprint 01 — Fermé

**Objectif**

Établir le socle Supabase optionnel et le statut backend explicite.

**Périmètre inclus**

- détection des états `not_configured`, `incomplete` et `configured` ;
- frontend fonctionnel sans Supabase ;
- affichage lisible du statut backend ;
- documentation d’audit, des paramètres attendus et de clôture ;
- validation de la base React, TypeScript strict, Vite, Bun et Supabase optionnel.

**Périmètre exclu**

- groupes, rôles, permissions et sessions métier ;
- Machine Learner, trading, exchange, worker, scheduler et automatisation ;
- backend local, Convex et persistance métier.

**Dépendances**

- base technique initiale SwiftHelper Clean `0.1.0` ;
- décisions utilisateur validées pour le statut Supabase et les interdictions de périmètre.

**Critères d’acceptation**

- trois états Supabase documentés et implémentés ;
- fonctionnement sans backend ;
- aucune valeur sensible affichée ou committée ;
- build et vérifications du socle réussis ;
- documentation et état Git cohérents.

**Risques**

- rendre Supabase obligatoire ;
- réintroduire une ancienne architecture SwiftYoGi par déduction ;
- élargir le socle vers une fonctionnalité métier non validée.

**Restauration**

Restaurer le tag annoté `v0.1.1` et son commit complet afin de retrouver le socle documenté, sans trading réel, sans automatisation et sans Supabase obligatoire.

**Passage au sprint suivant**

Le passage exige une confirmation du Product Conceptor et la conservation de la procédure de restauration `v0.1.1`.

**État du trading réel**

Interdit.

### v0.1.2 — Sprint 02 — Tests reproductibles et stabilité Freebuff

**Statut :** En cours. Aucune fonctionnalité métier n’est activée et le trading réel reste interdit.

**Objectif**

Garantir la reproductibilité de l’installation, du build, du lint, du preview, de la vérification HTTP et de la stabilité Freebuff.

**Périmètre inclus**

- tests reproductibles du socle Bun ;
- `bun install --frozen-lockfile` ;
- build TypeScript/Vite ;
- lint TypeScript ;
- démarrage du preview sur `0.0.0.0` ;
- vérification HTTP et documentation des résultats ;
- documentation `docs/sprints/sprint-02-tests.md`.

**Périmètre exclu**

- groupes, rôles, sessions métier et persistance ;
- trading, exchange, données de marché, Machine Learner et automatisation ;
- nouveau framework de test ou nouvelle stack sans validation.

**Dépendances**

- `v0.1.1` et son tag de restauration ;
- commandes Bun/Vite existantes ;
- environnement Freebuff disponible pour le preview.

**Critères d’acceptation**

- installation gelée réussie sans dépendance inattendue ;
- TypeScript strict, lint et build réussis ;
- preview accessible avec binding `0.0.0.0` ;
- HTTP vérifié ;
- limites, avertissements et tests non réalisés documentés ;
- état Git et restauration documentés.

**Risques**

- confondre un échec d’infrastructure Freebuff avec un échec applicatif ;
- introduire des dépendances uniquement pour tester ;
- rendre le build dépendant de secrets Supabase.

**Restauration**

Revenir au tag `v0.1.1`, réinstaller avec le lockfile existant et vérifier que le socle Supabase optionnel reste intact.

**Passage au sprint suivant**

Tous les critères de reproductibilité doivent être documentés et acceptés par le Product Conceptor.

**État du trading réel**

Interdit.

### v0.1.3 — Sprint 03 — Groupes, rôles, permissions et sessions

**Statut :** Implémentation locale du démonstrateur en cours ; God mode, providers et trading restent exclus.

**Objectif**

Définir et implémenter le modèle contrôlé des groupes, rôles, permissions et sessions après validation fonctionnelle explicite.

**Périmètre inclus**

- modèle de groupes ;
- rôles de groupe `owner`, `admin`, `moderator`, `member`, `viewer` ;
- hiérarchie de groupe `owner > admin > moderator > member > viewer` ;
- permissions de lecture, écriture et administration ;
- sessions et états associés ;
- règles de visibilité, retrait et suppression ;
- tests d’autorisation et de séparation des accès ;
- audit des actions sensibles ;
- fixtures fictives locales ;
- contrôle d’accès pur et centralisé ;
- affichage technique des groupes, membres, permissions et sessions.

**Périmètre exclu**

- trading réel ou paper trading ;
- connexion exchange ou provider ;
- God mode système ;
- Machine Learner décisionnel ;
- scheduler, worker et automatisation métier non spécifiés.

**Dépendances**

- tests reproductibles de `v0.1.2` ;
- modèle fonctionnel, rôles, permissions et sessions validés par le Product Conceptor ;
- aucune permission ne doit être déduite au-delà de la matrice validée.

**Critères d’acceptation**

- modèle et règles approuvés ;
- hiérarchie des rôles de groupe documentée, sans God mode dans cette hiérarchie ;
- matrice de permissions implémentée dans une fonction pure ;
- accès autorisés et refusés couverts par des vérifications ciblées ;
- fixtures fictives et affichage local vérifiés ;
- sessions et journaux cohérents ;
- aucune élévation de privilège non prévue ;
- restauration et migration documentées ;
- aucun God mode, provider ou trading implémenté.

**Risques**

- créer des rôles implicites ;
- mélanger compte technique, session et identité métier ;
- rendre une permission trop large ou non traçable.

**Restauration**

Restaurer `v0.1.2` et supprimer uniquement les données de test selon la procédure validée, sans toucher à la base technique précédente.

**Passage au sprint suivant**

Le build, le lint, le preview et les vérifications de périmètre doivent être réussis avant préparation de la fermeture v0.1.3.

**État du trading réel**

Interdit.

### v0.1.4 — Sprint 04 — Tests, paramètres et héritage SwiftYoGi

**Statut :** Résultat documentaire accepté par le Product Conceptor ; prêt pour confirmation de fermeture v0.1.4. Aucune source historique primaire SwiftYoGi n’a été retrouvée dans le dépôt et aucune implémentation SwiftYoGi n’est autorisée.

**Objectif**

Formaliser les tests, les paramètres et les éléments historiques de SwiftYoGi sans copier ni reconstruire une ancienne architecture.

**Périmètre inclus**

- sources historiques officiellement fournies ;
- tests de référence identifiés ;
- paramètres explicitement validés ;
- distinction entre héritage conservé, abandonné et inconnu ;
- documentation des décisions et des limites.

**Périmètre exclu**

- toute déduction en l’absence de source ;
- copie d’architecture SwiftYoGi ;
- activation d’une logique financière ou d’une automatisation ;
- migration de données non validée.

**Dépendances**

- validation des groupes, rôles, permissions et sessions de `v0.1.3` ;
- référence SwiftYoGi fournie par le Product Conceptor ;
- tests reproductibles disponibles.

**Critères d’acceptation**

- chaque élément historique possède une source ou est marqué absent ;
- aucun comportement n’est reconstruit par hypothèse ;
- les paramètres sont validés et testés ;
- les éléments non retrouvés restent explicitement non retrouvés ;
- la documentation ne présente aucune fonctionnalité non codée comme active.

**Risques**

- réintroduire une architecture historique incompatible ;
- transformer une expérimentation en exigence ;
- masquer une ambiguïté sous une valeur par défaut.

**Restauration**

Restaurer `v0.1.3` et conserver les sources historiques hors du code tant qu’elles ne sont pas validées.

**Passage au sprint suivant**

Les sources, paramètres et limites doivent être acceptés séparément par le Product Conceptor.

**État du trading réel**

Interdit.

### v0.1.5 — Sprint 05 — Machine Learner manuel et observation

**Statut :** En cours — outil d’observation `observe_only` uniquement ; aucune prédiction, aucun entraînement, aucune décision financière, aucun provider, scheduler, worker ou trading.

**Objectif**

Préparer un outil Machine Learner manuel et un mode observation contrôlé, sans décision automatique.

**Périmètre inclus**

- entrées synthétiques ou contrôlées ;
- observation manuelle ;
- propositions lisibles et export manuel éventuel ;
- journal des entrées, sorties et validations ;
- garde-fous d’inactivité.

**Périmètre exclu**

- entraînement autonome en production ;
- scoring financier actif ;
- décision ou application automatique ;
- données de production, scheduler ML et worker ML.

**Dépendances**

- paramètres et tests de `v0.1.4` ;
- définition validée du mode observation ;
- données synthétiques ou contrôlées approuvées.

**Critères d’acceptation**

- mode observation explicitement distingué d’une décision ;
- données d’entrée traçables et contrôlées ;
- aucune action financière possible ;
- sorties et limites journalisées ;
- arrêt et restauration vérifiables.

**Risques**

- présenter une proposition comme une décision ;
- introduire des données non contrôlées ;
- activer indirectement un modèle autonome.

**Restauration**

Revenir à `v0.1.4`, retirer les jeux de données de test conformément à la procédure et désactiver le module d’observation.

**Passage au sprint suivant**

Le Product Conceptor doit valider les limites du mode observation et les jeux de données autorisés.

**État du trading réel**

Interdit.

### v0.1.6 — Sprint 06 — Démonstrateur contrôlé et garde-fous visibles

**Statut :** En cours — démonstrateur frontend local contrôlé avec garde-fous visibles ; aucune exécution, automatisation ou fonctionnalité métier active.

**Objectif**

Présenter un démonstrateur contrôlé avec mode démo, journal et garde-fous visibles, sans exécution réelle.

**Périmètre inclus**

- mode démo explicitement signalé ;
- journal des actions et événements ;
- garde-fous visibles ;
- états d’arrêt et de blocage ;
- données synthétiques ou contrôlées ;
- tests de non-confusion entre démo et réel.

**Périmètre exclu**

- ordres, exchange réel et portefeuille réel ;
- automatisation métier ;
- activation d’un kill switch sur un moteur financier non existant ;
- données financières réelles non validées.

**Dépendances**

- mode observation contrôlé de `v0.1.5` ;
- règles de sécurité validées ;
- journal et restauration disponibles.

**Critères d’acceptation**

- l’interface identifie clairement le mode démo ;
- aucun flux démo ne peut être présenté comme une exécution réelle ;
- les garde-fous sont visibles et testés ;
- le journal est exploitable ;
- l’arrêt du démonstrateur est vérifiable.

**Risques**

- confusion utilisateur entre simulation et réel ;
- journal incomplet ;
- garde-fou visible mais non effectif.

**Restauration**

Restaurer `v0.1.5` et désactiver les données et parcours de démonstration.

**Passage au sprint suivant**

Une démonstration contrôlée et une revue de sécurité doivent être acceptées humainement.

**État du trading réel**

Interdit.

### v0.2.0 — Sprint 07 — Modèle de données et audit métier

**Statut :** En cours — modèle local de données, portefeuille virtuel et audit démonstratif ; aucun provider, trading, paper trading actif ou donnée de production.

**Objectif**

Structurer le modèle de données contrôlé pour les utilisateurs, portefeuilles, sessions, journaux et audits.

**Périmètre inclus**

- modèle de données validé ;
- utilisateurs et portefeuilles ;
- sessions ;
- journaux d’événements ;
- traces d’audit ;
- migrations, contraintes et restauration documentées.

**Périmètre exclu**

- exécution d’ordre ;
- aucune connexion exchange ou provider ;
- stratégie active et trading réel ;
- automatisation avant les garde-fous dédiés.

**Dépendances**

- démonstrateur et garde-fous de `v0.1.6` ;
- validation des rôles et permissions ;
- décision explicite sur la persistance.

**Critères d’acceptation**

- schéma validé et migrable ;
- permissions testées ;
- journaux et audits non ambigus ;
- sauvegarde et restauration vérifiées ;
- aucune donnée sensible de test committée.

**Risques**

- persister des données sans contrôle d’accès ;
- rendre une migration irréversible ;
- confondre portefeuille de démonstration et portefeuille réel.

**Restauration**

Restaurer le schéma et les données de test vers `v0.1.6` avec migrations réversibles et sauvegarde vérifiée.

**Passage au sprint suivant**

Le modèle de données, l’audit et la restauration doivent être approuvés avant toute donnée de marché.

**État du trading réel**

Interdit.

### v0.3.0 — Sprint 08 — Providers en lecture seule

**Statut :** En cours — fondation locale `demo-readonly` pour OKX et Binance, sans réseau, secret, provider réel ni écriture distante.

**Objectif**

Étudier et intégrer de manière contrôlée les providers candidats OKX et Binance en lecture seule, sans aucune exécution d’ordre.

**Périmètre inclus**

- abstraction provider ;
- providers candidats OKX et Binance ;
- lecture seule et données de marché ;
- contrôle de fraîcheur ;
- gestion des erreurs ;
- vérification des permissions ;
- séparation stricte entre lecture et écriture ;
- règle d’un seul provider actif à la fois ;
- contrôle de révocation et de renouvellement des secrets.

**Périmètre exclu**

- activation simultanée de plusieurs providers ;
- clés d’exécution ;
- création, modification ou annulation d’ordre ;
- portefeuille de production ;
- trading réel et automatisation d’exécution ;
- Bitpanda, Coinbase et tout autre provider non validé explicitement.

**Dépendances**

- modèle de données et audit de `v0.2.0` ;
- provider sélectionné et credentials validés séparément ;
- protection des secrets disponible ;
- aucune étude provider avant ce sprint.

**Critères d’acceptation**

- abstraction provider testée ;
- OKX et Binance traités comme candidats documentés ;
- un seul provider actif, les autres désactivés ;
- lecture seule démontrée ;
- absence d’endpoint d’écriture accessible ;
- contrôle de fraîcheur et erreurs journalisés ;
- aucune clé provider dans Git ou au frontend ;
- tests de révocation, de permissions et de désactivation ;
- restauration vérifiée.

**Risques**

- permission provider trop large ;
- fuite de clé ;
- activation accidentelle de plusieurs providers ;
- confusion entre données de marché et autorisation d’ordre.

**Restauration**

Désactiver le provider actif, révoquer ou renouveler ses credentials selon la procédure sécurisée, puis restaurer `v0.2.0` sans supprimer les procédures d’audit.

**Passage au sprint suivant**

La séparation lecture/écriture, la règle d’un seul provider et la gestion des secrets doivent être auditées et acceptées sans exception.

**État du trading réel**

Interdit.

### v0.4.0 — Sprint 09 — Swift Sentinel observe-only et fondation de sélection en analyse

**Statut :** Terminé techniquement — commit local créé, tag local `v0.4.0` créé ; push vers `origin/main` et publication du tag encore en attente de confirmation explicite ; Sprint 10 non démarré.

**Objectif**

Livrer la fondation interne « Swift Sentinel » en mode observe-only : recevoir un snapshot OHLCV ou un état de marché déjà disponible dans l’application et produire une analyse structurée, sans aucune possibilité d’exécution. Y est adjointe une fondation de sélection dynamique qui reste en analyse/simulation uniquement.

**Périmètre inclus**

- Swift Sentinel en observe-only : types de snapshot, types d’analyse, détecteur de régime, classifieur d’opportunité ;
- régimes `bull` / `bear` / `neutral` / `transition` / `unknown` ;
- directions `long` / `short` / `none` et opportunités `watch` / `candidate` / `none` ;
- confiance, qualité des données, raisons et `riskFlags` ;
- `executionAllowed: false` en littéral sur toute sortie ;
- fondation de sélection en analyse/simulation uniquement (30 paires fictives déterministes, indicateurs purs, scoring déterministe, risk gate, états `active` / `watch` / `frozen`) ;
- tests déterministes (hausse, baisse, neutre, transition, volatilité excessive, données insuffisantes, signal contradictoire, SL/TP, invalidation, cooldown, drawdown, frais, symétrie LONG/SHORT) ;
- documentation Sprint 09 correspondante.

**Garde-fous confirmés**

- aucun broker, aucun ordre, aucun appel réseau, aucun scheduler, aucun cron, aucun worker, aucun ML actif, aucune notification ;
- live bloqué : aucun trading réel ni automatisé ;
- `executionAllowed: false` ;
- RBAC, `ControlledDemo`, `isolate/` et kill-switch inchangés ;
- aucune dépendance ajoutée ;
- analyse neutre si les données sont insuffisantes ou contradictoires.

**Reporté au Sprint 10**

- paramètres métier ;
- univers final des paires ;
- calibration ;
- stratégies configurées ;
- opérations de configuration.

**État du trading réel**

Interdit.

### Sprint 10

Sprint 10 : configuration métier et validation des paramètres — périmètre à définir après clôture et synchronisation du Sprint 09.

### v0.6.0 — Sprint 11 — Readiness : scheduler, worker, notifications et exports

**Statut :** Préparation documentaire puis contrats purs — **aucune activation** ; scheduler, worker, notifications et exports restent **désactivés par défaut** (`schedulerEnabled: false`, `workerEnabled: false`, `notificationsEnabled: false`, `nightlyExportEnabled: false`), fail-closed.

**Portée**

- contrats purs d'un cycle scheduler : fonction déclenchée par l'appelant, jamais un processus résident ni un `setInterval`/`cron` autonome ;
- contrats worker, notifications et exports nightly, plans et validateurs ;
- tests de contrats (`tests/sprint-11-contracts.test.ts`).

**Garde-fous maintenus**

- aucun scheduler, worker, cron, timer ou notification actif ;
- aucun broker, ordre ou appel réseau ; `executionAllowed: false` ;
- kill-switch, Risk Engine, RBAC, ControlledDemo et `isolate/` inchangés.

**État**

Aucun Go live ni trading réel : le live reste interdit et aucune promesse d'exécution automatique n'est faite.

### v0.7.0 — Sprint 12 — Paper trading déterministe, sans ordre réel ni mode live

**Statut :** Clôturé — paper engine, fill/exit simulators, mark-to-market, position-ledger et paper-events implémentés localement et testés (`tests/paper-trading.test.ts`, 28 tests) ; déterminisme vérifié.

**Portée**

- planification paper : plan refusé sans plan d'entrée/SL/TP, config pending ou kill-switch actif ;
- ouverture, mark-to-market et sorties simulées (stop-loss, take-profit) sur capital virtuel isolé ;
- événements paper append-only, sans donnée sensible, `executionAllowed: false` sur toute sortie.

**Garde-fous maintenus**

- aucun ordre réel, aucun broker, aucun mode live, aucun réseau ;
- scheduler, worker, notifications, exports et ML désactivés ;
- kill-switch, Risk Engine et veto souverains.

**État**

Le live reste interdit ; le paper simule uniquement des décisions et positions virtuelles.

### v0.8.0 — Sprint 13 — Controlled shadow learner foundation

**Statut :** Clôturé — commit `71cc8d6` et tag annoté `v0.8.0` sur `main` ; fondation ML en observation/shadow contrôlé, **sans autorité d'exécution**.

**Portée**

- types, config, feature-contract et feature-validation ML ;
- authority-gate : le ML ne modifie jamais une décision déterministe ;
- shadow évaluateur local et déterministe : aucune API, aucun modèle externe, aucun entraînement, aucun réseau ; même entrée = même sortie ;
- évaluation pure (précision, rappel, calibration, drawdown simulé…), journal d'événements ML sans donnée sensible, registre de versions (promotion manuelle uniquement) ;
- moteur ML : modes `disabled` et `shadow` uniquement.

**Garde-fous maintenus**

- données insuffisantes ou contradictoires → no-trade ; probabilités et confiance bornées dans [0, 1] ;
- `executionAllowed: false` littéral partout ;
- kill-switch, Risk Engine et veto prioritaires et souverains.

**État**

L'observation reste sans exécution : aucun ML décisionnel, aucun Go live ni trading réel.

### v0.9.0 — Sprint 14 — Sécurité, exploitation, audit et Release Candidate (préparation)

**Statut :** Préparation documentaire — **aucune activation, aucun défaut critique** ; audit sécurité (12 contrôles) conforme ; cartographie, inventaire frontend, procédures de rollback et d'incident, périmètre ControlledDemo et Go/No-Go documentés ; tests de garde-fous durables écrits (`tests/rc-guardrails.test.ts`, 13 tests) ; version cible `v0.9.0` **non confirmée**.

**Portée**

- cartographie des modules et limites du périmètre ;
- audit sécurité en lecture seule : secrets, réseau, broker, ordres, RBAC, ControlledDemo, kill-switch, live ;
- inventaire des variables d'environnement (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — noms uniquement, sans valeur) ;
- scans durables : secrets, réseau, SDK broker, primitives d'ordre, live/automatisation, invariants de sécurité.

**Garde-fous maintenus**

- aucun broker, ordre, appel réseau, scheduler, worker, notification ou export actif ;
- kill-switch actif, Risk Engine et veto souverains, `executionAllowed: false` ;
- RBAC, ControlledDemo et `isolate/` inchangés.

**État**

Aucune activation live ni exécutoire ; la clôture Git et le tag restent soumis à une décision humaine explicite.

### Sprint 15 — Tests de robustesse et propriétés sur les garde-fous

**Statut :** Terminé localement (Phases 1 à 5) — sept nouveaux fichiers de tests : `tests/rbac.test.ts` (31), `tests/demo-controls.test.ts` (11), `tests/audit.test.ts` (18), `tests/backend-status.test.ts` (10), `tests/providers-registry.test.ts` (16), `tests/paper-events.test.ts` (18), `tests/pipeline-replay.test.ts` (10) ; **416 tests / 0 fail / 1 667 assertions — 19 fichiers** ; `src/` inchangé.

**Portée**

- RBAC : matrice complète des 15 permissions, hiérarchie owner → viewer, refus par défaut, transitions de session (close/block, raison obligatoire) ;
- ControlledDemo : état sûr et rejet de chaque déviation (mode, source, persistance, garde-fous, features) ;
- audit : validation append-only, champs requis, métadonnées sensibles interdites ;
- backend : `not_configured` / `incomplete` / `configured`, non-exposition des URL et clés ;
- providers : sélection unique, désactivation, RBAC, wrappers demo-readonly sans client réseau ;
- paper events : 9 kinds, déterminisme, sanitisation des raisons, limites documentées ;
- pipeline replay : déterminisme complet Sentinel → Selector → Risk → Paper → ML shadow → authority gate, kill-switch/veto, rejet des données `live`, absence de look-ahead.

**Garde-fous maintenus**

- tests locaux, déterministes, sans écriture, réseau, horloge ni aléa ;
- `executionAllowed: false` sur toutes les sorties ; kill-switch, Risk Engine et veto souverains ;
- RBAC et ControlledDemo inchangés ; aucune capacité live ou exécutoire ajoutée.

**État**

Aucun Go live ni trading réel ; la clôture Git et le tag restent soumis à une décision humaine explicite.

### Sprint 16 — Durcissement non exécutoire des contrats ControlledDemo et Paper Events

**Statut :** Durcissement local, non exécutoire — référence `v0.9.0`/`ffc82ba` ; les deux limites documentées au Sprint 15 sont fermées ; **424 tests / 0 fail / 1 705 assertions — 19 fichiers** (+8 tests, +38 assertions) ; `src/` limité aux 3 modules autorisés (`demo-controls.ts`, `paper-events.ts`, `paper-engine.ts`).

**Portée**

- `isControlledDemoSafe()` exige `demo.status === 'ready'` (seul statut admis) ; toute valeur absente, null, inconnue ou différente → non sûr (fail-closed) ; autres contrôles et fixture inchangés (`tests/demo-controls.test.ts`, 14 tests) ;
- `validatePaperEventInput(type, occurredAt)` : validation runtime pure, sans exception — `type` strictement dans les 9 kinds, `occurredAt` chaîne non vide, parseable, ISO 8601 complet (`YYYY-MM-DDTHH:mm:ss(.fraction)?(Z|±HH:mm)`) ; issues `invalid-type` / `missing-date` / `invalid-date` ;
- `createPaperEvent()` retourne `PaperEvent | null` (null sur entrée invalide), sans génération de date ni fallback ; forme de l'événement inchangée sur entrée valide (déterminisme, sanitisation, `executionAllowed: false`) ;
- `paper-engine.ts` : tous les appels passent par un helper fail-closed `eventList` — événement invalide omis, aucun fallback ni exception, statut du plan/position préservé ; logique market/sizing/risk/SL-TP/kill-switch inchangée ;
- `appendPaperEvent` reste append-only ; documentation `docs/sprints/sprint-16-hardening.md` ; RC §4.5 mis à jour (limites résolues).

**Garde-fous maintenus**

- convention fail-closed sans exception dans `src/` ;
- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto souverains ; RBAC et ControlledDemo non assouplis ;
- aucun réseau, broker, ordre, scheduler, worker, notification/export actif ; aucun ML décisionnel ; aucun `Date.now()` ni aléa ;
- `isolate/` hors périmètre absolu.

**État**

Aucun Go live ni trading réel : durcissement local et non exécutoire uniquement ; la clôture Git et le tag restent soumis à une décision humaine explicite.

### Sprint 17 — Gouvernance de version (métadonnée et test statique)

**Statut :** Alignement contrôlé de la métadonnée de version — référence de départ `v0.10.0`/`f941bc0` ; version de clôture visée **`0.11.0`** (futur tag annoté `v0.11.0`, non encore créé ni publié), `package.json.version` passé de `0.1.0` → `0.11.0` ; fenêtre pré-tag déclarée (statut `pending-release` du test statique) ; **447 tests / 0 fail / 1 795 assertions — 20 fichiers** ; `src/` et `bun.lock` intacts.

**Portée**

- `package.json.version = "0.11.0"` — modification limitée au champ `version` (scripts, dependencies, devDependencies, name, private, engines : inchangés) ;
- nouveau test statique `tests/version-metadata.test.ts` : helpers purs (`parseSemVer`, `parseReleaseTag`, `compareSemVer`, `latestReleaseTag`, `checkVersionAlignment`) testés par fixtures, plus lecture locale réelle de `package.json` et des refs de tags (`.git/refs/tags/` + `.git/packed-refs`) — local, déterministe, sans réseau, sans shell, sans écriture ;
- règle stricte : `package.json.version ===` dernier tag de release local SemVer `vX.Y.Z` sans préfixe `v` ; absence de tag local = informatif non bloquant ; package invalide ou divergence = échec explicite fail-closed ;
- fenêtre de clôture contrôlée : tant que `v0.11.0` n'existe pas dans les refs locales, l'état « package `0.11.0` / dernier tag `v0.10.0` » est déclaré via `closingWindow: true` (statut `pending-release`, prochain patch/minor uniquement) ; après création du tag annoté `v0.11.0`, alignement strict uniquement ;
- documentation : `docs/sprints/sprint-17-versioning.md` ; RC §4.5 actualisé (point gouvernance résolu au Sprint 17).

**Garde-fous maintenus**

- aucun changement sous `src/` ; `bun.lock` byte-identique ; aucune dépendance ajoutée, mise à jour ou supprimée ;
- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto souverains ; RBAC et ControlledDemo non assouplis ;
- aucun réseau, broker, ordre, scheduler, worker, notification/export actif ; aucun ML décisionnel ; aucun `Date.now()` ni aléa ;
- `isolate/` hors périmètre absolu.

**État**

Aucun Go live ni trading réel : alignement purement métadonnée/documentaire et test local ; la clôture Git et le tag restent soumis à une décision humaine explicite.

### Sprint 18 — Reproductibilité locale : tests de déterminisme et statut documenté

**Statut :** Renforcement local, non exécutoire — référence `v0.11.0`/`879962d` ; trois tests de propriété de déterminisme ajoutés pour Sentinel, Selector et Risk ; **450 tests / 0 fail / 1 826 assertions — 20 fichiers** (état aligned réel : 447 → 450 tests, 1 791 → 1 826 assertions) ; `src/` et `bun.lock` intacts.

**Portée**

- tests de propriété « mêmes entrées → mêmes sorties » + immuabilité des entrées : `tests/sentinel.test.ts` (`analyzeMarket`), `tests/selector.test.ts` (`runEngine`), `tests/risk.test.ts` (`evaluateRisk`) ;
- égalité structurelle stricte (`toEqual`) et `executionAllowed === false` vérifiés sur toutes les sorties ;
- statut documenté des cinq axes de reproductibilité dans `docs/sprints/sprint-18-reproducibility.md` ; RC §11 actualisé ;
- limites ouvertes conservées : build de production, reproductibilité d'artefacts (`dist/`) et revue complète versions/vulnérabilités/licences non vérifiés dans ce Sprint.

**Garde-fous maintenus**

- tests locaux, déterministes, sans écriture, réseau, horloge ni aléa ;
- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto souverains ; RBAC et ControlledDemo non assouplis ;
- aucune capacité live, broker, ordre, réseau, scheduler, worker, notification/export ou ML décisionnel ajoutée ;
- `isolate/` hors périmètre absolu.

**État**

Aucun Go live ni trading réel : renforcement de reproductibilité locale et documentation uniquement ; la clôture Git et le tag restent soumis à une décision humaine explicite.

### Sprint 19 — Dépendances et build reproductible (inventaire, politique, artefacts)

**Statut :** Documentation et vérification locale, non exécutoire — référence `v0.11.1`/`57d4c17` ; **450 tests / 0 fail / 1 826 assertions — 20 fichiers** ; build déterministe et byte-stable localement ; `src/` et `bun.lock` intacts.

**Portée**

- `docs/sprints/sprint-19-dependencies.md` : inventaire des 8 dépendances directes (3 prod, 5 dev), classification des risques, politique formelle (`bun.lock` source de vérité, `bun install --frozen-lockfile`, aucune ajout/mise à jour/suppression sans accord), limites licences/CVE (non attestables localement) ;
- `docs/sprints/sprint-19-build-artifacts.md` : deux builds successifs de `bun run build`, `dist/` byte-identique (`diff -r` vide), manifest SHA-256 stable ; structure `dist/` (4 fichiers), aucun sourcemap ; limites cross-environnement documentées ;
- RC §11 actualisé : axes build et dépendances passés de ⏳ à ✅ (limites conservées).

**Garde-fous maintenus**

- aucune dépendance modifiée (`package.json` hors `version`, `bun.lock` byte-identique) ;
- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto souverains ; RBAC et ControlledDemo non assouplis ;
- aucun réseau runtime, live, broker, ordre, scheduler, worker, notification/export ou ML décisionnel ;
- `isolate/` hors périmètre absolu.

**État**

Aucun Go live ni trading réel : inventaire, politique et vérification de build documentaires uniquement ; la clôture Git et le tag restent soumis à une décision humaine explicite.

### Sprint 20 — Consolidation du Release Candidate et préparation de clôture

**Statut :** Documentation et consolidation locale, non exécutoire — référence `v0.11.2`/`f984d39` ; **450 tests / 0 fail / 1 826 assertions — 20 fichiers** ; RC consolidé (§9.2, §11), checklist de release et document « prêt pour release » produits ; `src/` et `bun.lock` intacts.

**Portée**

- `docs/sprints/sprint-14-release-candidate.md` : §9.2 consolidé (nommage de version ✅, dépendances ✅, stratégies/constantes ✅ documentées, format d'audit ✅ documenté, périmètre démo ✅, responsable Go/No-Go ⏳) ; §11 marqué « statut final » (unités ✅ S18, pipeline ✅ partiel, build ✅ S19, dépendances ✅ S19, artefacts ✅ S19) ;
- `docs/sprints/sprint-20-release-checklist.md` : checklist interne A–F (prérequis techniques, garde-fous, documentation, limites, décision de version, trace Go/No-Go) ;
- `docs/sprints/sprint-20-release-readiness.md` : document « prêt pour release » (statut global, axes RC, garde-fous, limites, prérequis, manques, notes de version en ébauche) ;
- décision de version (`v0.11.3` patch vs `v0.12.0` minor) **à acter en Phase 4** par décision humaine.

**Garde-fous maintenus**

- aucun changement sous `src/` ; `bun.lock` byte-identique ; `package.json` inchangé dans cette phase ;
- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto souverains ; RBAC et ControlledDemo non assouplis ;
- aucun réseau runtime, live, broker, ordre, scheduler, worker, notification/export ou ML décisionnel ;
- `isolate/` hors périmètre absolu.

**État**

Aucun Go live ni trading réel : consolidation documentaire et préparation de clôture uniquement ; le choix de version, le commit, le tag et le push restent soumis à une décision humaine explicite en Phase 4.

## 4. Garde-fous jusqu’à v1.0.0

Jusqu’à la version `v1.0.0` incluse, les garde-fous suivants sont permanents :

- aucun solde réel ;
- aucun provider réel activé ;
- aucun secret ;
- aucun `.env` commité ;
- aucun ordre ;
- aucun trading ;
- aucun dépôt ;
- aucun retrait ;
- aucune mutation distante ;
- aucun WebSocket ;
- aucun scheduler ;
- aucun worker ;
- aucun ML décisionnel ;
- aucune synchronisation exchange ;
- `isolate/` inchangé ;
- portefeuille démo source de vérité ;
- audit append-only ;
- viewer/moderator conservés.

## 5. Règles de progression et de doute

La présence d’un sprint dans cette roadmap ne constitue pas une autorisation d’implémentation. Ne jamais :

- lancer un sprint futur automatiquement ;
- implémenter une fonctionnalité uniquement parce qu’elle apparaît ici ;
- considérer une documentation comme une fonctionnalité codée ;
- connecter un exchange ou activer un provider réel sans validation explicite ;
- activer plusieurs providers simultanément ;
- activer un scheduler, un worker, un WebSocket ou une synchronisation exchange sans validation explicite ;
- activer un ML décisionnel sans validation ;
- activer le trading réel avant `v1.0.0` et le Go/No-Go humain ;
- commiter des secrets ou un fichier `.env` ;
- modifier la stack sans accord ;
- modifier `isolate/`.

En cas de doute :

1. ne pas déduire ;
2. ne pas élargir le périmètre ;
3. ne pas coder ;
4. ne pas changer la stack ;
5. ne pas activer d’automatisation ;
6. poser une question explicite au Product Conceptor.

## 6. Gouvernance de version

Chaque sprint validé doit produire un état reproductible, une documentation de clôture, un commit identifiable et un tag correspondant. Aucun commit ni tag ne doit être créé sans confirmation séparée de l’utilisateur.

**Règle de synchronisation version / tag (Sprint 17) :** `package.json.version` (source de vérité de la métadonnée) doit correspondre, au moment de la clôture, au dernier tag annoté de release local `vX.Y.Z` sans le préfixe `v` — SemVer strict `X.Y.Z`, comparaison numérique par composante. La fenêtre entre le commit de clôture et la création du tag annoté est temporaire et documentée : le test statique retourne alors un statut `pending-release` déclaré (option `closingWindow: true`, prochain patch/minor uniquement), jamais une tolérance de divergence arbitraire ; la vérification statique du caractère annoté relève de la procédure de clôture Git (`git show <tag>`).

La roadmap est un document de planification. Sa création ou sa mise à jour ne ferme aucun sprint, ne modifie pas la version applicative, ne lance pas de fonctionnalité et n’autorise pas le trading réel.
