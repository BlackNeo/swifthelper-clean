# Sprint 06 — Démonstrateur contrôlé

**Projet :** SwiftHelper Clean
**Version cible :** `v0.1.6`
**Branche :** `main`
**Statut :** PRÊT POUR REVUE — aucune fermeture Git effectuée
**Mode :** `demo`

## 1. Objectif

Présenter un démonstrateur frontend contrôlé, local et lisible réunissant les groupes fictifs, les rôles, les permissions visibles, les sessions fictives et les observations synthétiques du Sprint 05.

Le démonstrateur rend ses garde-fous et ses fonctionnalités inactives visibles. Il ne constitue pas une application métier et ne permet aucune exécution réelle.

## 2. Périmètre inclus

- mode `demo` explicite ;
- groupes, membres, rôles et permissions fictifs ;
- sessions locales `demo`, `test` et `observe` ;
- observations synthétiques et statistiques descriptives ;
- garde-fous visibles ;
- état runtime `demo / ready` ou `demo / stopped` ;
- arrêt manuel local du démonstrateur ;
- liste explicite des fonctionnalités inactives ;
- données et persistance `local-only` ;
- journal visuel local des sessions et transformations.

## 3. Périmètre exclu

- provider ou exchange ;
- trading, ordre, stratégie ou portefeuille ;
- Machine Learner actif, entraînement ou décision ;
- scheduler, worker, notification ou export automatique ;
- God mode ;
- authentification réelle ;
- persistance Supabase ou backend métier ;
- secret, clé API, fichier `.env` ou donnée réelle ;
- action externe ou appel réseau.

## 4. Garde-fous visibles

Le démonstrateur affiche les garde-fous suivants, tous dans l’état `enforced` :

- données synthétiques ;
- flux sans écriture externe ;
- observation uniquement ;
- arrêt manuel ;
- aucune persistance métier.

La fonction pure `isControlledDemoSafe` vérifie le mode `demo`, la source `synthetic`, la persistance `local-only`, la présence des garde-fous et l’état de chaque garde-fou.

## 5. Fonctionnalités inactives

Les fonctionnalités suivantes sont affichées explicitement comme `inactive` :

- trading et ordres ;
- providers et exchange ;
- scheduler et worker ;
- Machine Learner décisionnel ;
- God mode ;
- authentification réelle.

Aucune de ces fonctionnalités n’est implémentée ou activée par le démonstrateur.

## 6. Données fictives

Les données présentées proviennent exclusivement des fixtures locales existantes :

- groupes et membres fictifs du Sprint 03 ;
- sessions fictives ;
- observations synthétiques du Sprint 05 ;
- provenance et transformations locales.

Le dossier préexistant `isolate/` n’est ni ouvert, ni utilisé comme source, ni modifié.

## 7. Arrêt manuel

L’interface fournit une action locale unique permettant d’arrêter le démonstrateur. Après arrêt, l’état devient `demo / stopped` et l’action est désactivée.

Cette action ne contacte aucun service, ne modifie aucune donnée externe et ne constitue pas un kill switch de production.

## 8. Interface contrôlée

L’interface présente :

- le statut backend Supabase optionnel ;
- les groupes et permissions ;
- les sessions et leurs états ;
- les observations et leur qualité ;
- les garde-fous actifs ;
- les fonctionnalités inactives ;
- le statut explicite du mode démo ;
- l’absence d’action financière.

Aucun libellé ne présente le démonstrateur comme une exécution réelle ou comme un outil de décision.

## 9. Tests ciblés

Aucune infrastructure de test dédiée n’existe dans le dépôt. Aucun framework n’a été ajouté.

La vérification Bun ciblée couvre :

- mode `demo` ;
- données `synthetic` ;
- persistance `local-only` ;
- présence des cinq garde-fous ;
- état `enforced` de chaque garde-fou ;
- présence des six fonctionnalités inactives ;
- état `inactive` de chaque fonctionnalité ;
- validation positive de `isControlledDemoSafe`.

Résultat : matrice réussie.

## 10. Vérifications techniques

- `bun install --frozen-lockfile` : réussi, aucune modification de dépendance ;
- `bun run build` : réussi, 81 modules transformés ;
- `bun run lint` : réussi ;
- `bun tsc -b --noEmit` : réussi ;
- `git diff --check` : réussi.

Le preview Freebuff est vérifié séparément avant la revue finale.

## 11. Sécurité et interdictions

- aucun provider ou exchange connecté ;
- aucun ordre, trading, stratégie ou portefeuille ;
- aucun Machine Learner actif ;
- aucun scheduler ou worker ;
- aucun God mode ;
- aucune authentification réelle ;
- aucune persistance Supabase métier ;
- aucun secret ou fichier `.env` ;
- aucune dépendance ajoutée ;
- aucun appel réseau ;
- aucune modification du dossier `isolate/`.

## 12. Limitations

- démonstrateur frontend local uniquement ;
- fixtures non persistées et non représentatives de données réelles ;
- garde-fous préparatoires, non équivalents à une sécurité backend ;
- arrêt manuel local, non équivalent à un kill switch de production ;
- aucune validation d’exploitation ou de sécurité de production ;
- aucune fonctionnalité inactive ne peut être activée par cette version.

## 13. Restauration

Le point de restauration est le tag `v0.1.5`, ciblant le commit :

`e99c533b5a5305e893a060b94324aeb3de1cec2b`

La restauration doit revenir à `v0.1.5` et supprimer uniquement les fichiers Sprint 06 après confirmation explicite, sans modifier ni supprimer `isolate/` et sans réécrire l’historique Git.

## 14. Critères d’acceptation

Le Sprint 06 est prêt pour revue si :

- le mode `demo` est visible ;
- les groupes, rôles, permissions, sessions et observations fictifs sont visibles ;
- les garde-fous sont visibles et vérifiés ;
- l’arrêt manuel est disponible ;
- les fonctionnalités inactives sont listées ;
- aucune action externe n’est disponible ;
- build, lint et TypeScript réussissent ;
- le preview répond HTTP 200 sur `0.0.0.0` ;
- aucune dépendance, donnée réelle ou secret n’est ajouté ;
- `isolate/` reste inchangé et hors périmètre ;
- aucun commit, tag ou push n’est effectué avant confirmation.

## 15. Conclusion du Sprint 06

Le démonstrateur contrôlé v0.1.6 est implémenté localement avec données fictives, observation uniquement, garde-fous visibles, fonctionnalités inactives explicites et arrêt manuel.

Aucune fonctionnalité financière ou automatisée n’est active.

**Statut : PRÊT POUR REVUE ET CONFIRMATION DE FERMETURE v0.1.6**

Commit proposé :

```text
feat(sprint-06): add controlled demo foundation v0.1.6
```

Tag proposé :

```text
v0.1.6
```
