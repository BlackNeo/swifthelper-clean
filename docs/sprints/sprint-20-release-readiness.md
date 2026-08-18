# Sprint 20 — Prêt pour release (statut, limites, garde-fous, Go/No-Go)

**Projet :** SwiftHelper Clean
**Référence :** `main = v0.11.2^{} = f984d39f59e8fd3fc19e87789f4bc22baf9b9651`
**Nature :** document interne de préparation de release, **non exécutoire**. Aucune case cochée n'active une capacité. Aucun Go live, trading réel, broker, ordre, réseau, scheduler/worker ou ML décisionnel.

---

## A. Statut global

État consolidé des Sprints 14, 18, 19 et 20 :

- déterminisme unitaire (Sentinel, Selector, Risk) et déterminisme de pipeline (chemin canonique) vérifiés par tests ;
- build reproductible et byte-stable **localement** (deux builds successifs identiques) ;
- dépendances inventoriées (8 directes) et politique formalisée (`bun.lock` source de vérité, `--frozen-lockfile`, aucun changement sans accord) ;
- garde-fous documentés (RC §10, roadmap §4) et testés (scans durables `tests/rc-guardrails.test.ts`, tests RBAC/ControlledDemo) ;
- documentation complète : RC, roadmap, sprints 14/17/18/19/20, checklist de release.

Référence : `main = v0.11.2^{} = f984d39f59e8fd3fc19e87789f4bc22baf9b9651` ; `450 pass / 0 fail / 1 826 assertions / 20 fichiers`.

---

## B. Axes RC (statut final)

| Axe | Statut final |
| --- | --- |
| Configuration / env | ✅ |
| Garde-fous live / paper / demo | ✅ |
| Risk Engine + veto | ✅ |
| Kill-switch actif | ✅ |
| RBAC + ControlledDemo | ✅ |
| Scheduler / worker | ✅ (désactivés) |
| ML shadow | ✅ (contrôlé) |
| Réseau | ✅ (absent) |
| Broker / ordres | ✅ (absents) |
| Notifications / exports | ✅ (désactivés) |
| Audit / journalisation | ✅ |
| Secrets / credentials | ✅ |
| Tests globaux | ✅ (450/0/1 826/20) |
| Build / typecheck / lint | ✅ |
| Reproductibilité — unité | ✅ (Sprint 18) |
| Reproductibilité — pipeline | ✅ partiel (Sprint 18, chemin canonique) |
| Reproductibilité — build | ✅ local (Sprint 19, byte-stable) |
| Reproductibilité — dépendances | ✅ partiel (Sprint 19, inventaire + politique) |
| Reproductibilité — artefacts | ✅ partiel (Sprint 19, checksum stable localement) |

**Aucun axe ❌ bloquant.**

---

## C. Garde-fous permanents

Documentés (RC §10, roadmap §4) et testés (scans + invariants `tests/rc-guardrails.test.ts`) :

- aucun réseau runtime, aucun live / broker / ordre ;
- scheduler / worker / notifications / exports désactivés ;
- ML non décisionnel (modes `disabled` / `shadow`) ;
- `executionAllowed: false`, kill-switch / Risk / veto souverains ;
- RBAC / ControlledDemo inchangés ;
- `isolate/` exclu.

---

## D. Limites acceptées

- Cross-environnement non testé (build, artefacts).
- Licences / CVE non attestées localement (`bun.lock` sans champ `license`, réseau requis).
- Reproductibilité pipeline : chemin canonique seul.
- Sourcemaps absentes (variabilité non exercée).
- Conditions RC §9.2 restantes :
  - version explicite des stratégies/constantes : ✅ documentée ;
  - format d'audit consolidé : ✅ documenté (IDs FNV-1a déterministes) ;
  - périmètre démo exact : ✅ documenté (durée/fixtures = décision humaine) ;
  - responsable Go/No-Go + trace écrite : ⏳ décision humaine.

---

## E. Prérequis pour release (déjà en place)

- déterminisme unitaire + pipeline ;
- build reproductible byte-stable localement ;
- politique de dépendances formalisée ;
- gouvernance de version stricte (`package.json.version ===` dernier tag annoté `vX.Y.Z`) ;
- garde-fous documentés et testés ;
- procédures rollback (§6 RC) et incident (§7 RC) ;
- inventaire frontend et variables d'environnement ;
- documentation RC / roadmap / sprints complète.

---

## F. Manque pour release

- checklist de release consolidée — ✅ créée en Phase 2 (`docs/sprints/sprint-20-release-checklist.md`) ;
- document « prêt pour release » — ✅ ce document (Phase 3) ;
- notes de version — ébauche ci-dessous (section G) ;
- résolution des conditions §9.2 restantes — ⏳ décision humaine ;
- nommage de version (`v0.11.3` patch vs `v0.12.0` minor) — ⏳ décision humaine ;
- trace écrite Go/No-Go — ⏳ décision humaine.

---

## G. Notes de version (ébauche)

### Option `v0.11.3` (patch)

Qualité interne et consolidation, sans incrément de capacité :

- **Sprint 18** : tests de déterminisme Sentinel / Selector / Risk (`mêmes entrées → mêmes sorties` + immuabilité) ; documentation reproductibilité (5 axes).
- **Sprint 19** : inventaire + politique des dépendances ; build vérifié déterministe et byte-stable localement ; checksum SHA-256 de `dist/`.
- **Sprint 20** : consolidation RC (§9.2, §11), checklist de release, document « prêt pour release », notes de version.
- **Limites acceptées** : cross-environnement non testé ; licences/CVE non attestées localement ; pipeline reproductible sur chemin canonique seul.
- **Garde-fous permanents** : aucun live/broker/ordre/réseau, scheduler/worker/notifications/exports désactivés, ML non décisionnel, `executionAllowed: false`, `isolate/` exclu.
- **Références** : `v0.11.1` → `57d4c1789ac807d15aba902e462c3ef0049a0643` ; `v0.11.2` → `f984d39f59e8fd3fc19e87789f4bc22baf9b9651`.

### Option `v0.12.0` (minor)

Incrément de capacité documentaire (l'état est « prêt pour release », documentation complète) :

- mêmes nouveautés que `v0.11.3` ci-dessus ;
- en plus : le passage en `v0.12.0` acte que la série de sprints 14–20 a produit un état RC **consolidé et documenté**, pas seulement une amélioration de qualité interne.
- mêmes limites et garde-fous.

---

## H. Décision de version (à prendre en Phase 4)

- **`v0.11.3` (patch)** : Sprint 20 considéré comme une amélioration de la qualité interne (documentation, checklist, consolidation RC).
- **`v0.12.0` (minor)** : Sprint 20 considéré comme un incrément de capacité (« prêt pour release », documentation complète).

La décision est **strictement humaine** et sera actée en Phase 4 (commit + tag annoté + push contrôlé).

---

## I. Garde-fous permanents (rappel)

- aucun réseau runtime, aucun live / broker / ordre ;
- scheduler / worker / notifications / exports désactivés ;
- ML non décisionnel ;
- `executionAllowed: false`, kill-switch / Risk / veto souverains ;
- `isolate/` exclu.
