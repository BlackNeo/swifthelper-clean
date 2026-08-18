# Sprint 17 — Gouvernance de version : alignement de la métadonnée et test statique

**Projet :** SwiftHelper Clean
**Référence de départ :** `v0.10.0` → commit `f941bc09a43053b88c06ac05cf1000f246f13e8b` (Sprint 16)
**Version de clôture visée :** `0.11.0` — futur tag annoté `v0.11.0` (non encore créé, non publié)
**Branche de référence :** `main`
**Date :** 18 août 2026
**Statut :** Alignement contrôlé de la métadonnée de version — **aucune capacité fonctionnelle ajoutée**

---

## 1. Contexte et état initial

- Sprint 16 clôturé et publié : `origin/main` = `f941bc0` = tag annoté `v0.10.0` ;
- validation de référence : **424 tests / 0 fail / 1 705 assertions / 19 fichiers** ;
- `package.json.version` était resté à **`0.1.0`** (valeur héritée du socle initial) alors que les tags annotés de release couvrent **`v0.1.1` → `v0.10.0`** (15 tags) ;
- cet écart était documenté comme « sujet de gouvernance distinct » dans `docs/sprints/sprint-14-release-candidate.md` §4.5 ;
- `isolate/` reste non suivi, hors périmètre absolu — jamais ouvert, modifié, stagé ou publié.

## 2. Décision d’alignement

Décision humaine (trajectoire A) : le Sprint 17 sera clôturé avec le tag annoté **`v0.11.0`** ; pour respecter la règle stricte, `package.json.version` doit porter **`0.11.0`** dans le même ensemble de changements que le commit de clôture.

- **Référence de départ (publiée)** : `v0.10.0` / `f941bc0` — dernier tag annoté de release au début du Sprint 17 ;
- **Version de clôture visée** : `0.11.0` — prochain minor après `v0.10.0`, porté par le futur tag annoté `v0.11.0` (non encore créé, non publié) ;
- **Fenêtre pré-tag temporaire et contrôlée** : tant que `v0.11.0` n'existe pas dans les refs locales, l'état « package `0.11.0` / dernier tag `v0.10.0` » est explicitement déclaré dans le test statique (option `closingWindow: true`, statut `pending-release`) — uniquement pour la prochaine version patch/minor, jamais pour une divergence arbitraire ;
- **Retour à l'alignement strict** : dès la création du tag annoté `v0.11.0` sur le commit de clôture, le test ne retourne plus que `aligned` (jamais `pending-release`).

La modification est **purement métadonnée** :

- `package.json` est `private: true` → aucune publication registry ;
- aucun script (`dev`, `build`, `preview`, `lint`) ne lit ni ne consomme la version ;
- `bun.lock` ne référence pas la version racine du package (les occurrences de `0.1.0` sont des versions transitives `browserslist`/`caniuse-lite`) → **`bun.lock` reste byte-identique** ;
- aucun impact build (`tsc -b && vite build`), tests, runtime ou dépendances.

## 3. Source de vérité et format

- **Source de vérité de la métadonnée de version :** `package.json.version` ;
- **Format :** SemVer strict `X.Y.Z` — composantes numériques sans zéros de tête (seul `0` seul est autorisé), ni pré-release, ni build metadata ;
- **Tag de release :** annoté, nommé `vX.Y.Z` (préfixe `v` + SemVer strict), créé sur le commit de clôture du sprint ;
- **Règle stricte :** `package.json.version ===` dernier tag de release local SemVer `vX.Y.Z` **sans le préfixe `v`** (comparaison numérique par composante, jamais lexicographique : `v0.1.9 < v0.10.0`).

## 4. Comportements définis

| Situation | Comportement |
| --- | --- |
| Aucun tag de release local | **Informatif, non bloquant** : la cohérence n’est pas vérifiable localement (clone sans tags) ; le test documente le comportement sans échouer ; les règles pures restent couvertes par fixtures |
| Tag le plus récent non SemVer | Ignoré pour le calcul du maximum ; si aucun tag valide → comportement « aucun tag » |
| `package.json` invalide / absent / sans `version` | **Échec explicite (fail-closed)** avec message |
| Divergence version package / tag | **Échec explicite (fail-closed)** avec message incluant version attendue et version constatée |
| Tag non annoté | Non détecté par le test statique (noms de refs uniquement) — la vérification du caractère annoté relève de la **procédure de clôture Git** (`git show <tag>`) |
| Fenêtre de clôture déclarée (package = prochain patch/minor après le dernier tag, tag non encore créé) | **`pending-release`** — temporaire et non bloquant, uniquement via `closingWindow: true` (état documenté de préparation de clôture) ; toute autre divergence reste `mismatch` (fail-closed) |

## 5. Test statique `tests/version-metadata.test.ts`

- Local, déterministe, lecture seule : aucune écriture, aucun réseau, aucun shell, aucun `git fetch`, aucun `spawn`, aucun `Date.now()`, aucun `Math.random()` ;
- helpers purs testés avec fixtures en mémoire : `parseSemVer`, `parseReleaseTag`, `compareSemVer`, `latestReleaseTag`, `checkVersionAlignment` ;
- lecture locale réelle : `package.json` (version `0.11.0`, clés de scripts exactement `dev`, `build`, `preview`, `lint`) et refs de tags (`.git/refs/tags/` + `.git/packed-refs`) via `Bun.file()` et `readdirSync` (`node:fs` — même API locale, sans shell ni réseau, que `tests/rc-guardrails.test.ts`) ;
- si un ou plusieurs tags SemVer sont trouvés localement, `package.json.version` doit correspondre au maximum numérique — sauf fenêtre de clôture déclarée (`closingWindow: true`) : la version peut être exactement le prochain patch/minor (statut `pending-release`) ;
- limite documentée dans le test : le caractère annoté des tags n’est pas vérifié ici (procédure de clôture Git).

## 6. Séquence de clôture (politique)

1. **Revue humaine** du Sprint 17 (ce document, la roadmap, le test, le diff) ;
2. **Commit de clôture** (sur confirmation distincte) incluant le bump de version et le test ;
3. **Tag annoté immédiat** `vX.Y.Z` sur le commit de clôture (sur confirmation distincte) ;
4. **Revalidation** après tag (test vert) ;
5. **Push** de `main` + tag sur confirmation séparée.

**Fenêtre commit/tag :** entre le commit de clôture (package `0.11.0`) et la création du tag annoté `v0.11.0`, la version package est temporairement « en avance d’un cran » sur le dernier tag local (`v0.10.0`). Ce séquencement est **explicitement déclaré** dans le test statique via l'option `closingWindow: true`, qui retourne le statut **`pending-release`** (temporaire, non bloquant) — uniquement lorsque la version est exactement le prochain patch/minor après le dernier tag. Toute divergence arbitraire reste `mismatch` (fail-closed) ; après la création de `v0.11.0`, seul l'alignement strict (`aligned`) est accepté. La fenêtre est donc un état déclaré et contrôlé, jamais une tolérance générale du test.

## 7. Absence d’impact fonctionnel

- `private: true` : aucune publication ;
- aucun script ne consomme la version : aucun impact build, dev, preview ou lint ;
- `bun.lock` inchangé (byte-identique) ;
- aucune dépendance ajoutée, mise à jour, supprimée ou installée ;
- rien sous `src/` : aucun changement applicatif, aucun flag, aucun contrat.

## 8. Restauration non destructive

Retour à la référence publiée `v0.10.0` / `f941bc0` :

- `git fetch origin` + vérification de `git status` (aucun travail local non commité à préserver) ;
- `git checkout --detach v0.10.0` (ou branche de hotfix depuis le tag) ;
- `bun install --frozen-lockfile` ; `bun tsc -b --noEmit` ; `bun test` ; `bun run lint` ;
- vérification : `git status` propre, `isolate/` intact, aucun fichier des sprints fermés supprimé ;
- interdiction de réécriture d’historique (`reset --hard`, `rebase`, amend, force-push).

## 9. Exclusions

- `isolate/` : non suivi, jamais ouvert, modifié, stagé ou publié ;
- `src/` : aucun changement ;
- `bun.lock` : aucun changement ;
- dépendances : aucune modification ;
- live, broker, ordre, réseau, scheduler/worker, notification/export, ML décisionnel : **aucune activation** ;
- aucun commit, tag, push, branche, Pull Request, release ou déploiement effectué par ce sprint sans confirmation distincte.

## 10. Go/No-Go

**Go** (conditions satisfaites) : validation de référence inchangée (424 tests / 1 705 assertions) + test `version-metadata.test.ts` vert (23 tests / 90 assertions) — **447 tests / 0 fail / 1 795 assertions / 20 fichiers** ; `bun tsc -b --noEmit`, `bun run lint`, `git diff --check` verts ; `bun.lock` byte-identique ; `package.json` modifié uniquement sur le champ `version` (`0.11.0`) ; fenêtre pré-tag déclarée (statut `pending-release`), alignement strict restauré après création de `v0.11.0` ; `isolate/` exclu.

**No-Go** : toute modification hors des 5 fichiers autorisés (`package.json`, `tests/version-metadata.test.ts`, `docs/sprints/sprint-17-versioning.md`, `docs/roadmap.md`, `docs/sprints/sprint-14-release-candidate.md`), toute modification de `src/` ou `bun.lock`, toute dépendance changée, tout échec de validation.

**Rappel permanent : le Sprint 17 ne produit aucun Go live, Go trading réel, Go broker ni Go déploiement.**