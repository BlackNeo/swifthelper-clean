# SwiftYoGi / SwiftHelper — Paramètres attendus à formaliser

**Date :** 11 août 2026
**Branche de travail :** `main`
**Nature du document :** spécification documentaire et trace de l’implémentation limitée du statut Supabase.

## Règle de lecture

Ce document ne crée aucun paramètre dans l’application. Il classe uniquement les éléments demandés selon leur état dans le dépôt actuel :

- **Observé** : présent explicitement dans un fichier ou vérifié par une commande ;
- **Absent** : aucune représentation trouvée dans le dépôt ;
- **Non validé** : une décision utilisateur est nécessaire avant toute définition ;
- **Interdit** : ne doit pas être ajouté à ce stade.

Une absence n’est pas une valeur par défaut. Aucun élément non validé ne doit être implémenté ou déduit.

## Décisions validées après l’audit

Les décisions utilisateur suivantes sont désormais validées pour le périmètre documentaire du Sprint 01 :

- SwiftYoGi reste une référence historique et fonctionnelle non implémentée et non retrouvée dans la base actuelle ; aucune déduction ou copie d’ancienne architecture n’est autorisée.
- Supabase reste optionnel et n’est disponible que si `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont toutes deux exploitables.
- Les deux variables absentes doivent laisser fonctionner le frontend sans backend ; une seule variable présente doit être traitée comme une configuration incomplète, sans tentative de connexion.
- Groupes, sessions métier, rôles, permissions, mode démo, mode observateur, kill switch métier et Machine Learner restent absents et hors implémentation des Sprints 01 et 02.
- Aucun secret, fichier `.env`, token, clé API ou vraie valeur sensible ne doit être ajouté au dépôt.

Ces décisions autorisent la préparation documentaire et les vérifications du socle uniquement. Elles n’autorisent ni commit, ni tag, ni publication, ni déploiement.

## 1. Paramètres techniques globaux

| Paramètre | État actuel | Valeur ou constat strictement observé |
|---|---|---|
| Nom du projet | Observé | Nom de package `swifthelper-clean`; nom produit affiché `SwiftHelper`. |
| Version | Observé | `0.1.0` dans `package.json`. |
| Branche de travail | Observé | `main`. Aucune branche ne doit être créée. |
| Mode Supabase activé / désactivé | Validé comme règle attendue | Supabase est disponible uniquement si les deux variables sont exploitables ; aucune valeur d’environnement courante n’est lue. |
| URL Supabase optionnelle | Observé | Nom de variable optionnelle `VITE_SUPABASE_URL`; aucune valeur réelle dans `.env.example`. |
| Clé anon Supabase optionnelle | Observé | Nom de variable optionnelle `VITE_SUPABASE_ANON_KEY`; aucune valeur réelle dans `.env.example`. |
| Mode sans backend | Observé | Supporté : si les deux variables manquent, le client est `null` et l’interface affiche l’état non configuré. |
| Port de preview | Observé | Port Freebuff configuré : `5173`. |
| Mode Freebuff | Observé | Commandes et configuration documentées pour Freebuff ; preview configuré avec `--host 0.0.0.0`. |
| État du build | Observé lors de l’audit | `bun run build` a réussi avec les variables Supabase retirées du processus ; build statique Vite produit dans `dist/`. À revalider si le code change. |
| État de l’installation Bun | Observé lors de l’audit | `bun install --frozen-lockfile` a réussi sans modification du lockfile. À revalider si les dépendances changent. |

### Paramètres techniques manquants à valider

- si `swifthelper-clean` est le nom technique définitif et `SwiftHelper` le nom produit définitif ;
- si le port `5173` est une exigence produit ou seulement la configuration actuelle du preview.

Aucune de ces décisions n’est ajoutée au code dans ce sprint.

## 2. Paramètres d’interface

| Paramètre | État actuel | Valeur ou constat strictement observé |
|---|---|---|
| État backend configuré / non configuré | Implémenté | `backendStatus` typé détermine l’état affiché. |
| Message affiché quand Supabase est absent | Observé | `Backend Supabase non configuré`. |
| État de configuration Supabase incomplète | Implémenté | Une seule variable, une valeur vide ou une URL HTTPS invalide affiche l’état incomplet et ne crée pas de client. |
| Écran d’accueil | Observé | Une page unique de fondation SwiftHelper dans `src/App.tsx`. |
| Vue de statut | Observé | Pastille d’état avec texte et indicateur coloré. |
| Affichage des blocs désactivés | Absent | Aucun bloc désactivé ou mécanisme d’activation/désactivation trouvé. |
| Mode démo | Absent / hors périmètre validé | Aucun mode démo ou sélecteur correspondant trouvé ; aucune donnée financière réelle ni simulation présentée comme réelle. |
| État du kill switch | Absent / hors périmètre validé | Aucun moteur métier ne l’utilise ; le principe de garde-fou est conservé pour une spécification ultérieure. |
| État des fonctionnalités non activées | Partiellement observé | Le README documente l’absence de trading, scheduler, worker, notifications et automatisation ; aucun état UI générique pour ces fonctionnalités n’existe. |

Le texte `Backend Supabase configuré` est affiché lorsque les deux variables sont exploitables. Cela ne valide pas un accès à une base, un schéma Supabase ou une fonctionnalité métier.

## 3. Paramètres de groupe

Aucun paramètre de groupe n’a de champ, type, composant, table ou logique dans le dépôt actuel. Tous les éléments suivants sont **absents pour la V1 technique et hors implémentation des Sprints 01 et 02** ; leur modèle fonctionnel futur reste à spécifier :

- identifiant de groupe ;
- nom de groupe ;
- description de groupe ;
- type de groupe ;
- propriétaire du groupe ;
- membres du groupe ;
- rôle de chaque membre ;
- niveau d’accès ;
- visibilité des données ;
- permissions de lecture ;
- permissions d’écriture ;
- permissions d’administration ;
- règles de retrait d’un membre ;
- règles de suppression d’un groupe ;
- hiérarchie des rôles ;
- notion de super-admin ;
- notion de modérateur ;
- notion de viewer ;
- notion de membre premium.

Aucun rôle, niveau d’accès, groupe ou permission ne doit être inventé à partir de ces noms.

## 4. Paramètres session / usage

Aucun modèle de session ou d’usage n’a été retrouvé. Les éléments suivants sont **absents pour la V1 technique et hors implémentation des Sprints 01 et 02** ; leur modèle fonctionnel futur reste à spécifier :

- identifiant de session ;
- mode manuel / démo / observateur ;
- durée de session ;
- date de création ;
- date d’expiration ;
- source des données ;
- état actif / inactif ;
- état bloqué / autorisé ;
- journal d’événements ;
- traçabilité des actions ;
- origine de l’exécution ;
- raison d’arrêt éventuelle.

Le simple fonctionnement de la page frontend ne constitue pas une session utilisateur et ne valide aucun de ces paramètres.

## 5. Paramètres Machine Learner

Aucun modèle, pipeline, entrée de données, journal d’apprentissage ou garde-fou ML n’existe dans le dépôt. Les éléments suivants sont **absents, inactifs et réservés à une documentation future** ; aucune spécification ML active n’est validée :

- état activé / désactivé ;
- mode observe / propose / applique ;
- source d’entrée ;
- fenêtre d’observation ;
- format des données ;
- labels acceptés ;
- score ou confiance ;
- seuils de validation ;
- sortie du learner ;
- export manuel éventuel ;
- journal d’apprentissage ;
- garde-fous d’inactivité.

Aucune dépendance ML, aucun modèle autonome et aucune règle de score ne doit être ajoutée sans spécification validée.

## 6. Paramètres de sécurité et garde-fous

| Paramètre | État actuel | Constat |
|---|---|---|
| Kill switch | Absent / hors périmètre validé | Aucun mécanisme présent ; aucune action financière ne peut être activée. |
| Blocage trading réel | Interdit | Aucune logique de trading n’existe ; aucun mécanisme d’exécution ne doit être ajouté. |
| Blocage exécution d’ordres | Interdit | Aucun ordre n’est implémenté. |
| Blocage connexion exchange | Interdit | Aucune connexion exchange n’est implémentée. |
| Blocage scheduler | Interdit | Aucun scheduler n’existe et aucun ne doit être ajouté. |
| Blocage worker | Interdit | Aucun worker n’existe et aucun ne doit être ajouté. |
| Blocage notifications | Interdit | Aucune notification n’est implémentée. |
| Blocage export nocturne | Interdit | Aucun export nocturne n’est implémenté. |
| Blocage automatisation métier | Interdit | Aucune automatisation métier ne doit être activée. |
| Détection de secrets | Absent comme mécanisme automatique | Aucune détection automatique trouvée ; la règle validée reste de ne jamais ajouter ni afficher de secret. |
| Interdiction de commit des fichiers `.env` | Règle validée, contrôle automatique absent | `.env.example` est autorisé sans valeur réelle ; aucun fichier `.env` réel ne doit être ajouté. |
| Interdiction des URLs inventées | Règle attendue | Aucune URL Supabase réelle n’est présente. Ne pas en créer. |
| Interdiction de production sans validation | Règle de gouvernance | Aucune procédure de production métier n’est implémentée ; toute mise en production future devra être explicitement validée. |

Les règles « interdit » ci-dessus décrivent des garde-fous de périmètre, pas des fonctionnalités à implémenter maintenant.

## 7. Paramètres explicitement interdits à ce stade

Les éléments suivants restent **absents et interdits** :

- logique de trading ;
- ordres réels ;
- stratégie financière active ;
- portefeuille de production ;
- connexion exchange réelle ;
- modèle ML autonome ;
- veto automatique ;
- automatisation métier ;
- backend local de production ;
- Convex ;
- secrets dans Git.

Le dépôt actuel ne contient aucune de ces fonctionnalités. Leur absence doit être conservée tant qu’une spécification séparée et validée ne lève pas explicitement une interdiction.

## 8. Règle de décision

Avant d’ajouter un paramètre, un champ, un état, une permission ou une fonctionnalité :

1. vérifier qu’il existe dans une spécification validée ;
2. vérifier sa valeur exacte et son périmètre ;
3. poser une question si la valeur, le sens ou l’autorité est ambigu ;
4. ne rien ajouter si le paramètre n’est pas confirmé ;
5. ne pas transformer une absence en valeur par défaut ;
6. conserver la stack React + TypeScript strict + Vite + Bun + Supabase optionnel ;
7. rester sur `main` et ne pas introduire Convex, backend local ou automatisation métier.

## Questions bloquantes — décisions validées

Les questions bloquantes du Sprint 01 ont reçu une validation utilisateur :

1. SwiftYoGi reste une référence historique non implémentée et non retrouvée ; aucune déduction n’est autorisée.
2. Supabase est optionnel selon la présence exploitable des deux variables ; une configuration partielle doit rester sans connexion.
3. Groupes, sessions métier et rôles ne sont pas implémentés dans les Sprints 01 et 02.
4. Les modes démo/observateur et le kill switch restent hors périmètre ; aucune action financière n’est activée.
5. Le Machine Learner reste une documentation future, inactive et sans spécification opérationnelle.
6. Aucun fichier `.env`, secret, token, clé API ou valeur sensible réelle ne doit être commité.
7. Les critères de reproductibilité du Sprint 02 sont documentés par l’utilisateur et devront être vérifiés dans `docs/sprints/sprint-02-tests.md` lors de ce sprint.

Aucune implémentation correspondante n’est autorisée dans le Sprint 01. Toute nouvelle ambiguïté devra faire l’objet d’une question séparée.
## Implémentation Sprint 01 — statut Supabase

La règle Supabase est maintenant implémentée sans ajouter de backend ni de logique métier :

| État | Condition vérifiée | Message affiché |
|---|---|---|
| `not_configured` | Les deux variables sont absentes ou vides. | `Backend Supabase non configuré` |
| `incomplete` | Une seule variable est présente, une valeur est vide ou l’URL n’est pas une URL HTTPS valide. | `Configuration Supabase incomplète` |
| `configured` | Les deux variables sont non vides et l’URL est suffisamment valide pour initialiser le client optionnel. | `Backend Supabase configuré` |

La logique est centralisée dans `src/lib/backend-status.ts`. Le client Supabase n’est créé que pour l’état `configured`, et aucune valeur d’environnement n’est affichée. L’interface rappelle également : `Aucune fonctionnalité métier n’est active dans cette version.`

Les groupes, rôles, sessions métier, Machine Learner, kill switch fonctionnel, trading, scheduler, worker, notifications, export et automatisation restent absents et interdits conformément aux décisions validées.

## Modifications de ce sprint

- `src/lib/backend-status.ts` ajouté pour la détection typée et centralisée ;
- `src/lib/supabase.ts` modifié pour utiliser cette détection et éviter toute initialisation partielle ;
- `src/App.tsx` modifié pour afficher les trois états ;
- `src/styles.css` modifié pour distinguer visuellement les états ;
- cette documentation mise à jour ;
- aucun framework de test ni dépendance ajoutée ;
- aucun secret, fichier `.env` ou valeur d’environnement réelle ajouté ;
- aucune branche créée.
