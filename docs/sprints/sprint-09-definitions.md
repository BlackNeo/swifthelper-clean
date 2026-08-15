# Sprint 09 — Définitions : Stratégies et paramètres

**Projet :** SwiftHelper Clean
**Version cible :** `v0.4.0`
**Branche :** `main`
**Statut :** phase Définitions — aucune implémentation, aucune note attribuée
**Commit proposé :** à confirmer après Implementation et audit du jalon 9

## Objectif du Sprint 09

Le Sprint 09 reste strictement limité à :

- stratégies déclaratives ;
- paramètres ;
- indicateurs purs ;
- constantes versionnées ;
- régimes déterministes ;
- fixtures fictives ;
- validations pures ;
- affichage technique ;
- tests déterministes ;
- audit documentaire du jalon.

Aucune stratégie ne doit générer ou exécuter un ordre.

## Contraintes absolues

Ne sont jamais recopiés ni implémentés dans SwiftHelper les fonctions ou concepts liés à :

- executor ;
- liveConfirmation ;
- liveConfirmationOps ;
- ircActions ;
- ircScheduler ;
- scheduler ;
- WebSocket ;
- provider réel ;
- clé API ;
- secret ;
- ordre ;
- trading ;
- dépôt ;
- retrait ;
- mutation distante ;
- ML décisionnel ;
- Convex ;
- Supabase ;
- billing ;
- email réel ;
- automation réelle.

Garde-fous permanents :

- aucun solde réel ;
- aucun compte réel ;
- aucun secret ;
- aucun provider réel activé ;
- aucune donnée réelle ;
- aucun appel réseau ;
- portefeuille démo conservé comme seule source de vérité ;
- audit append-only conservé ;
- viewer/moderator conservés ;
- `isolate/` inchangé et hors périmètre ;
- aucune dépendance ajoutée sans justification.

## Cinq points de définition

Chaque point indique : état, source, symbole ou document concerné, preuve disponible, éléments manquants, décision attendue et impact sur l’Implementation. Aucun point n’est complété par supposition.

### Point 1 — Liste exacte des stratégies

- **État :** à valider
- **Source :** dépôt de référence `BlackNeo/trade-orchestrator` (`src/convex/strategy/selector.ts`, `src/convex/strategy/backtest.ts`, `src/convex/strategy/schema.ts`) — non accessible dans l’environnement Freebuff
- **Symbole ou document concerné :** `docs/sprints/sprint-09-definitions.md`
- **Preuve disponible :** aucune (source externe non consultable)
- **Éléments manquants :** liste nominative et exacte des stratégies déclaratives à couvrir
- **Décision attendue :** le Product Conceptor fournit ou valide explicitement la liste exacte des stratégies
- **Impact sur l’Implementation :** aucune stratégie ne peut être codée tant que cette liste n’est pas confirmée

### Point 2 — Formules exactes des indicateurs

- **État :** à valider
- **Source :** dépôt de référence `BlackNeo/trade-orchestrator` (`src/convex/strategy/scoring.ts`, `src/convex/strategy/params.ts`) — non accessible dans l’environnement Freebuff
- **Symbole ou document concerné :** `docs/sprints/sprint-09-definitions.md`
- **Preuve disponible :** aucune (source externe non consultable)
- **Éléments manquants :** formules exactes, fenêtres et périodes de calcul
- **Décision attendue :** validation explicite des formules, fenêtres et périodes
- **Impact sur l’Implementation :** aucune formule ne sera fabriquée ; aucun indicateur ne sera codé sans formule validée

### Point 3 — Schéma des paramètres par paire, unités, bornes et valeurs par défaut

- **État :** à valider
- **Source :** dépôt de référence `BlackNeo/trade-orchestrator` (`src/convex/strategy/params.ts`, `src/convex/strategy/constants.ts`) — non accessible dans l’environnement Freebuff
- **Symbole ou document concerné :** `docs/sprints/sprint-09-definitions.md`
- **Preuve disponible :** aucune (source externe non consultable)
- **Éléments manquants :** schéma des paramètres, unités, bornes et valeurs par défaut par paire
- **Décision attendue :** validation explicite du schéma et de ses contraintes
- **Impact sur l’Implementation :** aucun paramètre ne sera ajouté sans source ni schéma validé

### Point 4 — Valeurs des constantes versionnées

- **État :** à valider
- **Source :** dépôt de référence `BlackNeo/trade-orchestrator` (`src/convex/strategy/constants.ts`) — non accessible dans l’environnement Freebuff
- **Symbole ou document concerné :** `docs/sprints/sprint-09-definitions.md`
- **Preuve disponible :** aucune (source externe non consultable)
- **Éléments manquants :** valeurs numériques exactes et identifiants de version des constantes
- **Décision attendue :** validation explicite des valeurs et de leur version
- **Impact sur l’Implementation :** aucune valeur de constante ne sera inventée ni codée sans validation

### Point 5 — Critères déterministes des régimes bull/bear/neutral et priorités en cas de conflit

- **État :** à valider
- **Source :** dépôt de référence `BlackNeo/trade-orchestrator` (`src/convex/strategy/regime.ts`) — non accessible dans l’environnement Freebuff
- **Symbole ou document concerné :** `docs/sprints/sprint-09-definitions.md`
- **Preuve disponible :** aucune (source externe non consultable)
- **Éléments manquants :** seuils, règles de classification bull/bear/neutral et priorités en cas de conflit
- **Décision attendue :** validation explicite des critères et des priorités de conflit
- **Impact sur l’Implementation :** aucun régime ne sera codé sans critères déterministes validés

## Audit de jalon 9 — grille et critères de sortie

L’audit de jalon 9 :

- intervient **après** l’Implementation du Sprint 09 ;
- intervient **avant** tout commit, tag et push ;
- **conditionne** la sortie du Sprint 09 ;
- est **distinct** de l’audit final `v1.0.0` ;
- n’attribue **aucune note** pendant la phase Définitions.

### Grille de notation

| Domaine | Poids |
|---|---:|
| Définitions et traçabilité | 15 % |
| Pureté et déterminisme | 20 % |
| Validation des paramètres | 15 % |
| Indicateurs et régimes | 15 % |
| Sécurité et absence d’exécution | 15 % |
| Tests et qualité technique | 10 % |
| Documentation et visibilité | 5 % |
| Périmètre et réversibilité | 5 % |

### Formule

```
note finale = somme(note du domaine × pondération)
```

### Notation par domaine

Pour chaque domaine, le rapport d’audit devra fournir :

- note de 0 à 10 ;
- poids ;
- résultat pondéré ;
- preuves ;
- écarts ;
- corrections.

| Domaine | Note /10 | Poids | Résultat pondéré | Preuves | Écarts | Corrections |
| --- | ---: | ---: | ---: | --- | --- | --- |
| Définitions et traçabilité | — | 15 % | — | à compléter après Implementation | à compléter | à compléter |
| Pureté et déterminisme | — | 20 % | — | à compléter après Implementation | à compléter | à compléter |
| Validation des paramètres | — | 15 % | — | à compléter après Implementation | à compléter | à compléter |
| Indicateurs et régimes | — | 15 % | — | à compléter après Implementation | à compléter | à compléter |
| Sécurité et absence d’exécution | — | 15 % | — | à compléter après Implementation | à compléter | à compléter |
| Tests et qualité technique | — | 10 % | — | à compléter après Implementation | à compléter | à compléter |
| Documentation et visibilité | — | 5 % | — | à compléter après Implementation | à compléter | à compléter |
| Périmètre et réversibilité | — | 5 % | — | à compléter après Implementation | à compléter | à compléter |

Aucune note n’est attribuée pendant la phase Définitions. La note réelle sera calculée uniquement après l’Implementation et la revue complète du diff.

### Critères PASS

Le jalon est PASS uniquement si :

- note finale >= 9,0 / 10 ;
- aucun défaut critique ;
- aucune information inventée ;
- les cinq points sont confirmés ou explicitement marqués « à valider » ;
- aucun appel réseau ;
- aucun secret ;
- aucune donnée réelle ;
- aucune méthode d’écriture ;
- aucun provider réel ;
- aucun ordre ;
- aucun trading ;
- portefeuille démo inchangé ;
- audit append-only conservé ;
- viewer/moderator conformes ;
- `isolate/` inchangé ;
- toutes les vérifications techniques réussies.

### Critères FAIL

Le jalon est FAIL si :

- une formule est inventée ;
- un paramètre est ajouté sans source ;
- une valeur réelle apparaît ;
- une fonction d’exécution est introduite ;
- un appel réseau existe ;
- un secret est détecté ;
- une observation modifie le portefeuille ;
- une vérification échoue ;
- un fichier hors périmètre est touché.

## Sources consultées

- Dépôt de travail : `BlackNeo/swifthelper-clean` (accessible).
- Dépôt externe : `BlackNeo/trade-orchestrator` — non accessible dans l’environnement Freebuff ; aucune donnée n’a été recopiée ni inventée.
- Dépôt externe : `BlackNeo/clean-dashboard-app` — non accessible dans l’environnement Freebuff ; aucune donnée n’a été recopiée ni inventée.

En conséquence, les cinq points de définition restent **à valider** : aucune formule, aucun seuil, aucune valeur et aucune stratégie ne sont définis par supposition.
