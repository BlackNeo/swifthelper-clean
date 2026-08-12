# Sprint 05 — Outil d’observation Machine Learner

**Projet :** SwiftHelper Clean
**Version cible :** `v0.1.5`
**Branche :** `main`
**Statut :** PRÊT POUR REVUE — aucune fermeture Git effectuée
**Mode de l’outil :** `observe_only`

## 1. Objectif

Créer une fondation locale, typée et contrôlée pour recueillir des observations fictives, vérifier leur qualité, regrouper les résultats, calculer des statistiques descriptives et conserver la provenance des transformations.

Ce sprint prépare un futur Machine Learner sans créer de modèle, sans entraînement et sans décision financière.

## 2. Définition du mode observe

Le mode `observe_only` autorise uniquement :

- la lecture d’observations synthétiques, de fixtures ou de tests manuels explicitement fournis ;
- la validation déterministe de la qualité ;
- les agrégations descriptives ;
- l’affichage technique ;
- la journalisation locale de la provenance ;
- l’arrêt manuel de l’outil.

Une observation ne constitue pas une prédiction, un signal, un conseil, une recommandation, une décision financière ni une preuve de performance.

Aucun appel réseau, aucune action irréversible et aucune automatisation ne sont disponibles.

## 3. Périmètre inclus

- types TypeScript stricts pour `ObservationRecord` ;
- sources autorisées `synthetic`, `fixture` et `manual-test` ;
- feature sets versionnés et définitions numériques ou catégorielles ;
- validation pure et déterministe de la qualité ;
- qualités `valid`, `incomplete` et `invalid` ;
- traçabilité de la provenance et de la transformation ;
- agrégations par qualité, source et session ;
- statistiques descriptives moyenne, minimum et maximum pour les valeurs numériques ;
- fixtures fictives couvrant la matrice demandée ;
- affichage local du statut `observe_only` et des statistiques ;
- vérifications Bun ciblées sans framework de test.

## 4. Périmètre exclu

- bibliothèque ou dépendance Machine Learner ;
- TensorFlow, PyTorch, scikit-learn ou équivalent ;
- modèle, entraînement, score décisionnel ou patch automatique ;
- prédiction, signal, conseil ou décision financière ;
- stratégie, paramètre de trading, ordre ou portefeuille ;
- provider, exchange, données de production ou appel réseau ;
- scheduler, worker, notification ou export automatique ;
- Supabase métier, backend local, Convex ou persistance métier ;
- secret, clé API, fichier `.env` ou donnée personnelle ;
- modification des groupes, rôles et sessions du Sprint 03.

## 5. Modèle ObservationRecord

Le modèle strict contient :

- `id` : identifiant de l’observation ;
- `sessionId` : session locale obligatoire ;
- `source` : source contrôlée et validée à l’exécution ;
- `observedAt` : date d’observation ;
- `featureSet` : identifiant, version et définitions des valeurs ;
- `values` : valeurs numériques, catégorielles ou explicitement manquantes ;
- `metadata` : métadonnées locales sans secret ;
- `quality` : qualité calculée ;
- `provenance` : référence, transformation, date et mode d’exécution.

Aucun type `any` n’est utilisé. Les valeurs numériques sont contrôlées contre `NaN` et les valeurs infinies. Les feature sets doivent posséder un identifiant et une version non vide.

## 6. Sources autorisées

Sources acceptées :

- `synthetic` ;
- `fixture` ;
- `manual-test`.

La validation refuse toute source différente, notamment une source d’exchange ou de provider. Les fixtures ne contiennent aucun prix réel, solde, ordre, identifiant exchange, secret, email ou donnée personnelle.

## 7. Validation de qualité

La fonction pure `validateObservation` produit un rapport déterministe avec une qualité et une liste d’erreurs explicites.

Elle vérifie notamment :

- identifiant vide ou absent ;
- `sessionId` vide ou absent ;
- date absente, invalide ou incohérente avec la date de référence ;
- source absente ou interdite ;
- feature set absent ou non versionné ;
- valeur manquante ;
- type incompatible avec une définition numérique ou catégorielle ;
- `NaN` ;
- valeur infinie ;
- doublon d’identifiant ;
- provenance absente ou invalide ;
- clé de métadonnée pouvant contenir un secret.

Les règles de classement sont :

- `invalid` si au moins une erreur structurelle ou interdite est détectée ;
- `incomplete` si aucune erreur invalide n’est détectée mais qu’une valeur est manquante ;
- `valid` si toutes les contraintes sont respectées.

La validation ne produit aucune décision métier.

## 8. Agrégations descriptives

`analyzeObservations` et `aggregateObservations` calculent uniquement :

- nombre total ;
- nombre valide ;
- nombre incomplet ;
- nombre invalide ;
- première et dernière date observée interprétables ;
- nombre par source ;
- nombre par session ;
- moyenne descriptive ;
- minimum ;
- maximum.

Les statistiques numériques sont calculées uniquement pour les observations valides et les valeurs finies correspondant à une définition numérique.

Aucune classification financière, aucun seuil de trading, aucune recommandation et aucune prédiction ne sont produits.

## 9. Traçabilité

Chaque observation conserve une provenance locale comprenant :

- une référence de fixture ou de saisie ;
- la transformation appliquée ;
- la date de transformation ;
- le mode d’exécution `synthetic`, `fixture` ou `manual`.

Les résultats de validation conservent les codes, messages et champs en erreur. La traçabilité est locale et préparatoire ; elle ne constitue pas une traçabilité de production.

## 10. Fixtures

Les fixtures locales couvrent :

1. observation valide ;
2. observation incomplète ;
3. identifiant absent ;
4. session absente ;
5. date absente ;
6. valeur `NaN` ;
7. valeur infinie ;
8. timestamp futur incohérent ;
9. source interdite ;
10. doublon d’identifiant ;
11. feature set versionné différent.

Les données sont fictives et explicitement identifiées par leurs références de provenance. Le dossier préexistant `isolate/` n’est pas utilisé comme source de données.

## 11. Résultats des tests

Aucune infrastructure de test dédiée n’existe dans le dépôt. Aucun framework de test n’a été ajouté.

Une matrice Bun ciblée a vérifié :

- observation valide acceptée ;
- absence d’identifiant refusée ;
- absence de session refusée ;
- absence de date refusée ;
- source interdite refusée ;
- `NaN` refusé ;
- infini refusé ;
- valeur manquante classée `incomplete` ;
- provenance obligatoire ;
- doublon signalé ;
- feature set versionné ;
- agrégation déterministe ;
- absence de réseau et de logique de décision.

Résultat de la matrice :

- total : `11` observations fictives ;
- valides : `2` ;
- incomplètes : `1` ;
- invalides : `8` ;
- source interdite détectée : `1` ;
- agrégation numérique `intensity` sur observations valides : `2` valeurs.

Vérifications techniques :

- `bun install --frozen-lockfile` : réussi, aucune modification de dépendance ;
- `bun run build` : réussi, 79 modules transformés ;
- `bun run lint` : réussi ;
- `bun tsc -b --noEmit` : réussi ;
- `git diff --check` : réussi.

## 12. Sécurité

- aucune dépendance ML ajoutée ;
- aucun secret, token ou clé API ajouté ;
- aucun fichier `.env` ajouté ;
- aucune donnée réelle ou personnelle utilisée ;
- aucune valeur sensible affichée ;
- aucun appel réseau ajouté ;
- aucune source provider ou exchange connectée ;
- aucune transformation ne peut produire une action financière ;
- `isolate/` n’a pas été ouvert, modifié, staged ou utilisé comme source ;
- l’outil reste local et non persistant.

## 13. Limitations

- les observations sont uniquement locales et fictives ;
- aucune qualité de production n’est garantie ;
- aucune ingestion externe n’est disponible ;
- aucune décision ou prédiction n’est produite ;
- les statistiques descriptives ne mesurent aucune performance financière ;
- la provenance ne constitue pas encore un audit de production ;
- la validation backend et la persistance sont hors périmètre ;
- le mode `observe_only` ne constitue pas une sécurité backend de production.

## 14. Questions ouvertes

Les questions suivantes restent à traiter dans des sprints futurs, sans modifier le périmètre du Sprint 05 :

1. Quelle politique de conservation locale ou persistante sera validée pour les observations ?
2. Quel schéma de données sera retenu avant toute persistance métier ?
3. Quelles sources contrôlées pourront être autorisées après le Sprint 08 ?
4. Quels critères humains permettront un jour d’évaluer une proposition de Machine Learner ?
5. Quelle procédure d’audit et de restauration sera requise pour des données non synthétiques ?

Aucune question ouverte n’autorise un modèle, un provider, une prédiction ou une automatisation dans ce sprint.

## 15. Critères d’acceptation

Le Sprint 05 est prêt pour revue :

- les observations sont typées ;
- les fixtures sont fictives ;
- la validation de qualité est déterministe ;
- les agrégations sont descriptives ;
- la provenance est conservée ;
- les erreurs sont traçables ;
- aucune prédiction n’est produite ;
- aucun entraînement n’est lancé ;
- aucune décision financière n’est produite ;
- aucune dépendance ML n’est ajoutée ;
- aucun provider, exchange, scheduler ou worker n’est connecté ;
- aucun secret n’est présent ;
- le build, le lint et TypeScript réussissent ;
- le mode observe est affiché sans action irréversible ;
- `isolate/` reste inchangé et hors périmètre ;
- aucun stage, commit, tag ou push n’a été effectué.

## 16. Restauration

Le point de restauration est le tag `v0.1.4`, ciblant le commit :

`9af7dd9cda6da0204d3330bca9be893d58ea6a82`

La restauration consiste à revenir à `v0.1.4` et à retirer uniquement les fichiers Sprint 05 après confirmation explicite, sans supprimer ni modifier `isolate/` et sans réécrire l’historique Git.

## 17. Conclusion du Sprint 05

Une fondation locale d’observation `observe_only` est implémentée avec validation déterministe, agrégations descriptives, provenance et fixtures fictives.

Le système ne prédit pas, ne conseille pas, ne modifie aucun paramètre, ne produit aucune décision financière et ne connecte aucun provider. Aucun Machine Learner autonome n’est actif.

**Statut : PRÊT POUR REVUE ET CONFIRMATION DE FERMETURE v0.1.5**

Le commit proposé est :

```text
feat(sprint-05): add observe-only ML foundation v0.1.5
```

Le tag proposé est :

```text
v0.1.5
```
