# Sprint 07 — Modèle de données, portefeuille et audit

**Projet :** SwiftHelper Clean
**Version cible :** `v0.2.0`
**Branche :** `main`
**Statut :** PRÊT POUR REVUE — aucune fermeture Git effectuée

## 1. Objectif

Créer une fondation locale et strictement fictive pour les utilisateurs, groupes, rôles, memberships, sessions, observations, portefeuille virtuel, snapshots, allocations et événements d’audit.

Le sprint prépare les futurs providers et le futur paper trading sans les implémenter.

## 2. Périmètre inclus

- modèles TypeScript stricts pour portefeuille, balances, snapshots, allocations et audit ;
- modes `demo`, `test` et `observe` uniquement ;
- sources `synthetic`, `fixture` et `manual-test` uniquement ;
- fixtures locales fictives ;
- validations pures ;
- snapshots locaux immuables dans le modèle ;
- allocations descriptives ;
- journal d’audit local append-only ;
- application de la visibilité du Sprint 03 ;
- affichage du portefeuille virtuel, de sa provenance et de sa qualité ;
- affichage des événements d’audit et de leur résultat.

## 3. Périmètre exclu

- provider, exchange, OKX ou Binance ;
- solde, position ou donnée de production ;
- ordre, trading, stratégie, signal ou portefeuille réel ;
- paper trading actif ;
- Machine Learner, scheduler, worker ou notification ;
- persistance Supabase définitive ou migration ;
- authentification réelle ;
- secret, clé API, fichier `.env` ou Convex.

## 4. Modes demo, test et observe

Les objets portent un mode explicite :

- `demo` : données fictives affichées dans le démonstrateur ;
- `test` : données destinées aux vérifications ;
- `observe` : données descriptives sans action.

Aucun mode `paper` ou `live` n’existe dans ce sprint. Le portefeuille est explicitement en mode `demo` et ne représente aucun compte exchange.

## 5. Modèles de données

Les modèles ajoutés sont :

- `Portfolio` : identité, owner ou groupe, mode, devise, statut et source ;
- `AssetBalance` : actif fictif, quantité, valorisation descriptive, date, source et qualité ;
- `PortfolioSnapshot` : capture immuable, balances, valeur virtuelle, provenance et qualité ;
- `Allocation` : répartition descriptive, quantité, pourcentage, date et source ;
- `AuditEvent` : acteur, contexte, action, entité, résultat, raison, métadonnées, source et mode ;
- `DataProvenance` : origine, mode, dates, session, transformation et référence.

Aucun type `any` n’est utilisé.

## 6. Portefeuille virtuel

Le portefeuille affiché est nommé :

> Portefeuille virtuel de démonstration

Il utilise uniquement la devise fictive `SYN`, la source `fixture` et le mode `demo`.

L’interface affiche explicitement :

> Aucune valeur affichée ne représente un solde réel.

et :

> Aucune donnée de production et aucun ordre ne sont utilisés.

Les valeurs, actifs et quantités sont synthétiques et ne constituent ni rendement, ni profit, ni perte, ni recommandation.

## 7. Snapshots et allocations

Un snapshot valide et un snapshot incomplet sont fournis en fixtures. Le snapshot valide contient des balances fictives, une valeur virtuelle et une provenance locale.

Les allocations affichées sont descriptives uniquement. Leurs pourcentages totalisent `100` dans la fixture valide et ne constituent pas une recommandation d’allocation.

Les snapshots sont créés avec une copie immuable des balances dans le modèle local. Aucun prix live ou recalcul de marché n’est effectué.

## 8. Journal d’audit local

Le journal local est append-only : `appendAuditEvent` retourne une nouvelle liste sans modifier la liste existante.

Les fixtures couvrent notamment :

- visualisation d’un groupe ;
- visualisation d’un portefeuille ;
- visualisation d’un snapshot ;
- consultation d’une garde-fou ;
- filtrage du démonstrateur ;
- arrêt manuel ;
- événement accepté, rejeté, bloqué et informatif.

L’interface affiche :

> Audit local de démonstration — non destiné à la production.

Aucun événement ne contient de secret ou de donnée personnelle réelle.

## 9. Provenance et qualité

Les validations pures couvrent :

- portefeuille ;
- balance ;
- snapshot ;
- allocation ;
- événement d’audit ;
- métadonnées sensibles.

Les contrôles détectent les identifiants manquants, modes ou sources interdits, dates invalides, valeurs `NaN` ou infinies, quantités négatives, pourcentages hors intervalle, provenance absente, acteur absent, action non autorisée et clés sensibles dans les métadonnées.

Les résultats sont `valid`, `incomplete` ou `invalid`.

## 10. Règles de visibilité

La logique `canAccess` du Sprint 03 est réutilisée :

- les rôles de groupe peuvent consulter les données de groupe selon leur contexte ;
- la visibilité d’audit affichée utilise le contexte de lecture moderator ;
- viewer reste limité à la lecture autorisée ;
- aucune visibilité ne donne accès à un secret, provider ou donnée de production ;
- aucun rôle `god` n’est ajouté.

Aucune permission n’active une écriture externe ou une action financière.

## 11. Fixtures

Les fixtures contiennent :

- un portefeuille virtuel actif ;
- un portefeuille virtuel archivé ;
- trois balances synthétiques ;
- un snapshot valide ;
- un snapshot incomplet ;
- deux allocations descriptives ;
- sept événements d’audit ;
- une session demo et un groupe fictif associés ;
- plusieurs rôles fictifs déjà présents dans le démonstrateur.

Aucun email, nom réel, compte exchange, clé API, solde réel ou prix réel n’est utilisé.

## 12. Tests

Aucune infrastructure de test dédiée n’existe. Aucun framework n’a été ajouté.

La matrice Bun ciblée vérifie :

- portefeuille valide et portefeuille sans id ;
- mode interdit ;
- balance valide, `NaN` et infini ;
- snapshot valide et provenance absente ;
- allocation valide et pourcentage hors intervalle ;
- événement valide, acteur absent et action interdite ;
- métadonnée sensible ;
- journal append-only ;
- visibilité viewer et moderator ;
- fonctionnement sans Supabase ni provider ;
- absence de trading et d’ordre.

Résultat : matrice réussie.

## 13. Sécurité

- aucun provider ou exchange connecté ;
- aucune clé API ou valeur secrète ;
- aucune donnée de production ;
- aucune persistance Supabase définitive ;
- aucune action externe ;
- aucun ordre, signal ou stratégie ;
- aucun paper trading actif ;
- aucun Machine Learner, scheduler ou worker ;
- `isolate/` n’a pas été modifié, utilisé ou inclus.

## 14. Limitations

- portefeuille et audit uniquement locaux ;
- fixtures fictives non représentatives de comptes réels ;
- valeur virtuelle descriptive sans performance ;
- audit préparatoire, non équivalent à un audit de production ;
- contrôle d’accès frontend/local, non équivalent à une sécurité backend ;
- aucune sauvegarde ou persistance métier définitive ;
- aucun provider ne peut être configuré par cette version.

## 15. Restauration

Le point de restauration est le tag `v0.1.6`, ciblant le commit :

`eaf1998947f154fd2256aad26d8db28495ea0607`

La restauration doit revenir à `v0.1.6` et retirer uniquement les fichiers Sprint 07 après confirmation explicite, sans modifier ni supprimer `isolate/` et sans réécrire l’historique Git.

## 16. Critères d’acceptation

Le Sprint 07 est prêt pour revue si :

- les modèles sont typés ;
- les données demo sont fictives ;
- le portefeuille est explicitement virtuel ;
- les snapshots sont descriptifs et immuables dans le modèle ;
- les allocations ne sont pas des recommandations ;
- l’audit local est append-only et traçable ;
- la provenance et la qualité sont conservées ;
- le contrôle d’accès existant est réutilisé ;
- aucune donnée réelle n’est utilisée ;
- aucun provider, trading, paper trading, Machine Learner, scheduler ou worker n’est ajouté ;
- build, lint, TypeScript et preview réussissent ;
- `isolate/` reste inchangé et hors périmètre ;
- aucun commit, tag ou push n’est effectué avant confirmation.

## 17. Conclusion du Sprint 07

La fondation locale du modèle de données, du portefeuille virtuel et de l’audit est implémentée avec des fixtures fictives, des validations déterministes, une provenance conservée et une visibilité compatible avec le démonstrateur.

Aucune donnée réelle, connexion provider, persistance définitive, action financière ou automatisation n’est active.

**Statut : PRÊT POUR REVUE ET CONFIRMATION DE FERMETURE v0.2.0**

Commit proposé :

```text
feat(sprint-07): add data portfolio and audit foundation v0.2.0
```

Tag proposé :

```text
v0.2.0
```
