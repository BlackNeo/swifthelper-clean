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

### v0.4.0 — Sprint 09 — Stratégies et paramètres

**Objectif**

Formaliser les stratégies, indicateurs, paramètres par paire, régimes de marché et constantes sans exécution d’ordre.

**Périmètre inclus**

- stratégies documentées ;
- indicateurs ;
- paramètres par paire ;
- régimes de marché ;
- constantes versionnées ;
- tests déterministes et reproductibles.

**Périmètre exclu**

- exécution exchange ;
- gestion de capital réel ;
- décision autonome ;
- trading réel.

**Dépendances**

- données de marché lecture seule de `v0.3.0` ;
- sources et paramètres validés ;
- journaux disponibles.

**Critères d’acceptation**

- chaque stratégie et constante est documentée ;
- résultats déterministes sur jeux de test ;
- paramètres séparés du code lorsque nécessaire ;
- absence de route d’exécution ;
- restauration de la configuration vérifiée.

**Risques**

- surinterpréter un indicateur ;
- introduire des paramètres non validés ;
- connecter une stratégie à un ordre par défaut.

**Restauration**

Restaurer `v0.3.0` et désactiver les stratégies sans supprimer les données de test nécessaires à l’audit.

**Passage au sprint suivant**

Les stratégies doivent être testées sans possibilité d’exécution et approuvées pour le périmètre suivant.

**État du trading réel**

Interdit.

### v0.5.0 — Sprint 10 — Risque, veto, arrêts d’urgence et God mode

**Objectif**

Construire le moteur de risque, le veto, les limites, le kill switch et les arrêts d’urgence, puis spécifier le God mode système séparé des groupes.

**Périmètre inclus**

- limites de risque ;
- règles de veto ;
- kill switch ;
- arrêts d’urgence ;
- états bloqué/autorisé ;
- spécification du God mode système ;
- limites absolues du God mode ;
- tests de priorité, d’échec sûr et de reprise contrôlée.

**Périmètre exclu**

- activation du trading réel ;
- contournement du kill switch ;
- exécution exchange ;
- activation du trading par le God mode ;
- décision ML autonome.

**Dépendances**

- stratégies et paramètres de `v0.4.0` ;
- journaux, permissions et restauration ;
- validation des règles de risque par le Product Conceptor.

**Critères d’acceptation**

- blocage par défaut en cas d’incertitude ;
- kill switch testable, visible et prioritaire ;
- limites et veto journalisés ;
- God mode séparé des groupes, sans contournement des garde-fous ;
- arrêts d’urgence vérifiés ;
- reprise soumise à autorisation explicite ;
- tests négatifs complets.

**Risques**

- garde-fou contournable ;
- état bloqué mal persisté ;
- reprise automatique dangereuse.

**Restauration**

Restaurer `v0.4.0` et désactiver le moteur de risque sans réactiver de chemin d’exécution.

**Passage au sprint suivant**

Aucun scheduler ou worker ne peut passer avant l’audit et l’acceptation du moteur de risque.

**État du trading réel**

Interdit.

### v0.6.0 — Sprint 11 — Scheduler, worker et tâches contrôlées

**Objectif**

Introduire un scheduler, un worker, des tâches idempotentes, des notifications et des exports contrôlés après mise en place du moteur de risque.

**Périmètre inclus**

- scheduler ;
- worker ;
- tâches idempotentes ;
- reprises et erreurs ;
- notifications contrôlées ;
- exports contrôlés ;
- observabilité des tâches.

**Périmètre exclu**

- activation du trading réel ;
- ordre exchange ;
- tâche non idempotente ;
- contournement du kill switch ou du veto.

**Dépendances**

- moteur de risque de `v0.5.0` ;
- journaux, permissions et procédure d’arrêt ;
- infrastructure d’exécution approuvée.

**Critères d’acceptation**

- tâches idempotentes démontrées ;
- scheduler et worker arrêtables ;
- erreurs, reprises et doublons maîtrisés ;
- notifications sans secret ;
- exports contrôlés et auditables ;
- arrêt global testé.

**Risques**

- exécution en double ;
- reprise après panne non sûre ;
- automatisation déclenchée malgré un blocage.

**Restauration**

Arrêter scheduler et worker, restaurer `v0.5.0`, puis vérifier l’absence de tâche active.

**Passage au sprint suivant**

Une revue d’idempotence, d’arrêt et d’observabilité doit être acceptée.

**État du trading réel**

Interdit.

### v0.7.0 — Sprint 12 — Paper trading et simulation complète

**Objectif**

Simuler le pipeline complet en paper trading avec erreurs, frais, slippage et replay, sans ordre réel.

**Périmètre inclus**

- paper trading ;
- simulation du pipeline complet ;
- erreurs ;
- frais ;
- slippage ;
- replay ;
- comparaison des résultats et journalisation.

**Périmètre exclu**

- ordre réel ;
- clé exchange d’écriture ;
- capital réel ;
- activation automatique depuis une simulation.

**Dépendances**

- moteur de risque de `v0.5.0` ;
- tâches contrôlées de `v0.6.0` ;
- stratégies et données de marché validées.

**Critères d’acceptation**

- pipeline simulé de bout en bout ;
- frais et slippage reproductibles ;
- erreurs et rejets couverts ;
- replay déterministe ;
- aucune requête d’ordre réel ;
- résultats audités et restaurables.

**Risques**

- simulation trop éloignée des contraintes réelles ;
- confusion paper/live ;
- replay non déterministe.

**Restauration**

Désactiver le paper trading et restaurer `v0.6.0` avec les jeux de simulation archivés séparément.

**Passage au sprint suivant**

Le pipeline simulé doit être accepté comme simulation uniquement, avec ses limites explicitement documentées.

**État du trading réel**

Interdit.

### v0.8.0 — Sprint 13 — Machine Learner contrôlé

**Objectif**

Ajouter un Machine Learner contrôlé en mode observe, avec propositions de paramètres, validation humaine et rollback.

**Périmètre inclus**

- mode observe ;
- propositions de paramètres ;
- validation humaine ;
- journal des versions et décisions ;
- rollback explicite ;
- jeux de données contrôlés et évaluations reproductibles.

**Périmètre exclu**

- décision automatique ;
- application automatique de paramètres ;
- entraînement non contrôlé ;
- connexion directe à une exécution réelle ;
- suppression du veto humain.

**Dépendances**

- simulation paper trading de `v0.7.0` ;
- moteur de risque ;
- gouvernance des données et validation humaine.

**Critères d’acceptation**

- mode observe techniquement distinct ;
- chaque proposition possède une trace et une validation ;
- rollback testé ;
- aucune proposition ne peut déclencher un ordre ;
- évaluations et limites documentées ;
- arrêt du module vérifié.

**Risques**

- dérive des données ;
- interprétation excessive d’un score ;
- application implicite d’une proposition.

**Restauration**

Désactiver le Machine Learner, restaurer la dernière configuration validée de `v0.7.0` et conserver les journaux d’audit.

**Passage au sprint suivant**

La validation humaine, le rollback et les limites doivent être démontrés avant la Release Candidate.

**État du trading réel**

Interdit.

### v0.9.0 — Sprint 14 — Sécurité, God mode et Release Candidate

**Objectif**

Finaliser la sécurité, le God mode, les secrets, l’authentification forte, le monitoring, les sauvegardes, la restauration, le rollback et la Release Candidate.

**Périmètre inclus**

- gestion sécurisée des secrets ;
- authentification forte ;
- God mode sécurisé, audité et séparé des rôles de groupe ;
- vérification des limites absolues du God mode ;
- monitoring ;
- sauvegarde ;
- restauration ;
- rollback ;
- contrôles d’accès ;
- tests de sécurité ;
- Release Candidate auditable.

**Périmètre exclu**

- autorisation implicite du trading réel ;
- publication sans validation ;
- secret dans Git ;
- contournement des arrêts d’urgence ou du Go/No-Go.

**Dépendances**

- Machine Learner contrôlé de `v0.8.0` ;
- moteur de risque, scheduler et paper trading ;
- procédures d’exploitation et de restauration.

**Critères d’acceptation**

- aucun secret dans les sources ou artefacts livrés ;
- authentification forte et permissions auditées ;
- monitoring et alertes vérifiés ;
- sauvegarde et restauration testées ;
- rollback démontré ;
- Release Candidate reproductible ;
- rapport de sécurité accepté.

**Risques**

- couverture de sécurité incomplète ;
- restauration non testée en conditions réalistes ;
- confondre Release Candidate et autorisation de production.

**Restauration**

Revenir à `v0.8.0` ou à la dernière Release Candidate validée, révoquer les accès concernés et vérifier les sauvegardes.

**Passage au sprint suivant**

Le Product Conceptor doit accepter le rapport de sécurité et autoriser explicitement l’évaluation finale `v1.0.0`.

**État du trading réel**

Interdit.

### v1.0.0 — Sprint 15 — Socle complet et Go/No-Go humain

**Objectif**

Fournir un socle complet techniquement prêt pour un éventuel trading réel supervisé, après validation Go/No-Go humaine.

**Périmètre inclus**

- intégration des composants validés des sprints précédents ;
- contrôles d’accès, sessions, journaux et audit ;
- God mode séparé, sécurisé et audité ;
- données de marché et séparation lecture/écriture ;
- provider validé en lecture seule avec un seul provider actif ;
- stratégies et moteur de risque ;
- kill switch et arrêts d’urgence ;
- scheduler et worker contrôlés ;
- paper trading et replay ;
- Machine Learner en mode contrôlé avec validation humaine ;
- sécurité, monitoring, sauvegarde, restauration et rollback ;
- rapport Release Candidate et dossier de décision Go/No-Go.

**Périmètre exclu avant décision humaine**

- activation automatique du trading réel ;
- exécution d’ordre sans autorisation séparée ;
- suppression du veto ou du kill switch ;
- passage en production sans décision tracée ;
- comportement financier non couvert par les tests et l’audit.

**Dépendances**

- acceptation de `v0.9.0` ;
- validation de tous les critères des sprints précédents ;
- provider lecture seule validé et limité à un seul provider actif ;
- God mode sécurisé et audité ;
- procédures de restauration et rollback testées ;
- décision humaine du Product Conceptor.

**Critères d’acceptation**

- tous les composants du socle sont intégrés et audités ;
- les tests, le build et les contrôles de sécurité passent ;
- aucun secret n’est committé ;
- le paper trading et les replays sont reproductibles ;
- les limites, veto, kill switch et arrêts d’urgence sont testés ;
- les limites absolues du God mode sont vérifiées ;
- le provider actif est validé en lecture seule et aucun second provider n’est actif ;
- sauvegarde, restauration et rollback sont démontrés ;
- le monitoring est opérationnel ;
- le dossier Go/No-Go est complet ;
- une validation humaine séparée est enregistrée avant toute autorisation d’exécution réelle.

**Risques**

- considérer la complétude technique comme une décision financière ;
- autoriser une exécution avant le Go/No-Go ;
- sous-estimer une limite ou un scénario d’arrêt ;
- perdre la traçabilité de la décision humaine.

**Restauration**

Restaurer `v0.9.0` ou la dernière Release Candidate validée, désactiver toute autorisation d’exécution et vérifier le kill switch, le rollback et les sauvegardes.

**Passage au sprint suivant**

Aucun sprint automatique ne suit `v1.0.0`. Une éventuelle autorisation de trading réel doit faire l’objet d’une décision humaine séparée, explicite, tracée et réversible.

**État du trading réel**

Techniquement préparé mais interdit par défaut. Autorisable uniquement après un Go/No-Go humain séparé.

## 4. Règles de progression et de doute

La présence d’un sprint dans cette roadmap ne constitue pas une autorisation d’implémentation. Ne jamais :

- lancer un sprint futur automatiquement ;
- implémenter une fonctionnalité uniquement parce qu’elle apparaît ici ;
- considérer une documentation comme une fonctionnalité codée ;
- connecter un exchange ou provider avant le Sprint 08 ;
- activer plusieurs providers simultanément ;
- activer un worker avant le moteur de risque ;
- activer le Machine Learner en mode décisionnel sans validation ;
- activer le trading réel avant `v1.0.0` et le Go/No-Go humain ;
- contourner le kill switch ou les limites du God mode ;
- activer le trading réel via le God mode ;
- commiter des secrets ;
- modifier la stack sans accord.

En cas de doute :

1. ne pas déduire ;
2. ne pas élargir le périmètre ;
3. ne pas coder ;
4. ne pas changer la stack ;
5. ne pas activer d’automatisation ;
6. poser une question explicite au Product Conceptor.

## 5. Gouvernance de version

Chaque sprint validé doit produire un état reproductible, une documentation de clôture, un commit identifiable et un tag correspondant. Aucun commit ni tag ne doit être créé sans confirmation séparée de l’utilisateur.

La roadmap est un document de planification. Sa création ou sa mise à jour ne ferme aucun sprint, ne modifie pas la version applicative, ne lance pas de fonctionnalité et n’autorise pas le trading réel.
