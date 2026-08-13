# Sprint 08 — Read-only providers

**Projet :** SwiftHelper Clean
**Version cible :** `v0.3.0`
**Branche :** `main`
**Statut :** développement local en cours — providers démo read-only, sans réseau ni secrets
**Commit proposé :** `docs(sprint-08): define readonly provider boundaries`

## Objectif

Préparer l’intégration contrôlée de providers candidats OKX et Binance en lecture seule.

Cette spécification ne constitue ni une connexion provider, ni une validation d’accès exchange, ni une autorisation de trading.

## Contraintes absolues

- aucune branche dédiée ;
- aucun provider réel activé ;
- aucune clé, aucun secret et aucune donnée d’identification dans Git ;
- aucun ordre ;
- aucun trading ;
- aucune écriture vers un exchange ;
- aucun solde réel ;
- portefeuille démo conservé comme seule source de vérité ;
- un seul provider actif à la fois ;
- viewer et moderator conservés ;
- journal append-only conservé ;
- données simulées par défaut ;
- Sprint 08 non considéré comme terminé avant validation complète.

## Étapes

1. Définir l’interface read-only commune.
2. Ajouter les adaptateurs contrôlés OKX/Binance sans secrets.
3. Bloquer explicitement toute opération d’écriture.
4. Ajouter les états d’erreur, timeout et indisponibilité.
5. Ajouter les tests de portefeuille, audit et visibilité.
6. Exécuter `bun install --frozen-lockfile`, build, lint, TypeScript et scan des secrets.
7. Vérifier le diff et l’état propre de `main` avant revue.

## Frontière de l’interface read-only

L’interface future devra séparer explicitement :

- la sélection d’un provider candidat ;
- l’état du provider (`disabled`, `available`, `unavailable`, `timeout`, `error`) ;
- les opérations de lecture autorisées ;
- les erreurs et leur provenance ;
- la fraîcheur des données ;
- le mode d’exécution (`demo`, `test` ou `observe`).

Aucune méthode d’écriture ne doit exister dans le contrat read-only. Les opérations d’ordre, de transfert, de dépôt, de retrait, d’activation live et de modification d’un solde sont hors contrat.

## Providers candidats

OKX et Binance sont des candidats documentaires uniquement dans ce sprint.

- aucun adaptateur réel n’est activé ;
- aucune URL réelle n’est ajoutée ;
- aucune clé ou permission provider n’est ajoutée ;
- aucun appel réseau n’est autorisé par cette préparation ;
- aucun provider supplémentaire n’est ajouté sans validation explicite.

La règle d’exploitation future est : un seul provider actif à la fois ; tous les autres restent désactivés.

## États d’erreur prévus

Le futur contrat devra pouvoir représenter sans action financière :

- provider désactivé ;
- provider indisponible ;
- timeout ;
- réponse invalide ;
- données périmées ;
- permission insuffisante ;
- erreur inconnue ;
- lecture refusée par le contexte de groupe.

Ces états devront être visibles, traçables et sans repli silencieux vers une donnée réelle ou une source non validée.

## Visibilité et audit

Les règles du Sprint 03 et du Sprint 07 restent applicables :

- `viewer` conserve une lecture limitée au contexte autorisé ;
- `moderator` conserve la lecture des données et des événements d’audit autorisés ;
- les rôles ne voient aucune clé, aucun secret ou identifiant sensible ;
- le journal append-only est conservé ;
- les données simulées restent la source par défaut ;
- le portefeuille démo reste la seule source de vérité avant validation d’une donnée provider.

Toute lecture future devra conserver sa source, son mode, son timestamp, sa fraîcheur, son statut de qualité et sa provenance.

## Tests attendus

La phase d’implémentation future devra couvrir au minimum :

- lecture avec provider désactivé ;
- lecture avec réponse valide simulée ;
- timeout simulé ;
- indisponibilité simulée ;
- permission insuffisante ;
- donnée périmée ;
- réponse invalide ;
- absence de méthode d’écriture ;
- séparation viewer/moderator ;
- conservation de l’audit append-only ;
- conservation du portefeuille démo ;
- absence de secret et de donnée réelle.

## Sécurité des secrets

Aucune valeur réelle ne doit apparaître dans ce document ou dans Git.

Lors d’une implémentation future :

- les secrets devront rester hors du frontend ;
- aucune clé ne devra être committée ;
- les permissions devront être limitées à la lecture ;
- les accès devront être révocables et renouvelables ;
- les erreurs ne devront pas révéler de secret ;
- le provider devra rester désactivable.

Aucune configuration de secret n’est nécessaire pour cette préparation documentaire.

## Implémentation locale en cours

La fondation technique locale comprend désormais :

- un contrat `ReadonlyProvider` limité à `getStatus`, `getMarkets` et `getBalances` ;
- les modes et statuts provider explicitement typés ;
- des adaptateurs OKX et Binance strictement `demo-readonly` ;
- des fixtures locales dont chaque balance porte `source: demo` ;
- un registre immutable avec un seul candidat sélectionnable à la fois ;
- une sélection et une désactivation enregistrées dans l’audit append-only ;
- des erreurs contrôlées sans propagation de données sensibles ;
- une visibilité locale viewer/moderator sans possibilité d’écriture distante ;
- une interface indiquant qu’aucun compte réel n’est connecté.

Aucun `fetch`, appel HTTP, SDK exchange, URL distante, signature, credential ou méthode d’écriture n’est présent. Le portefeuille démo reste la seule source de vérité et aucune réponse provider ne le modifie.

## Hors périmètre

- ordre ;
- exécution ;
- trading ;
- dépôt ou retrait ;
- synchronisation d’un solde réel ;
- activation d’un provider réel ;
- déploiement ;
- Sprint 09 ;
- stratégie, signal, portefeuille réel ou paper trading actif.

## État de cette préparation

Le code applicatif local contient uniquement la fondation démo read-only décrite ci-dessus. Aucun provider réel, exchange, appel réseau ou secret n’est ajouté.

Le Sprint 08 ne sera considéré comme terminé qu’après les tests de contrat, la revue de sécurité, la vérification du diff et la validation explicite.
