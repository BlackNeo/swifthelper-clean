# Sprint 20 — Checklist de release (interne)

**Projet :** SwiftHelper Clean
**Référence :** `main = v0.11.2^{} = f984d39f59e8fd3fc19e87789f4bc22baf9b9651`
**Usage :** liste de contrôle de clôture de la série Sprints 14–20. Aucune case cochée n'active une capacité : ce document est une trace interne, non exécutoire. Aucun Go live, trading réel, broker, ordre, réseau, scheduler/worker ou ML décisionnel.

## A. Prérequis techniques

- [ ] 450 pass / 0 fail / 1 826 assertions / 20 fichiers (ou plus, mais 0 fail).
- [ ] src/ et bun.lock intacts (hors version).
- [ ] package.json.version aligné avec le dernier tag.
- [ ] tests/version-metadata.test.ts verts en état aligned.
- [ ] tests/rc-guardrails.test.ts verts.
- [ ] build byte-stable localement vérifié.
- [ ] aucun fichier inattendu, isolate/ exclu.

## B. Garde-fous permanents

- [ ] Aucun réseau runtime, aucun live/broker/ordre.
- [ ] Scheduler/worker/notifications/exports désactivés.
- [ ] ML non décisionnel (disabled/shadow).
- [ ] executionAllowed: false, kill-switch/Risk/veto souverains.
- [ ] RBAC / ControlledDemo inchangés.
- [ ] isolate/ exclu.

## C. Documentation

- [ ] RC §9.2 et §11 mis à jour avec statuts finaux.
- [ ] docs/sprints/sprint-18-reproducibility.md présent.
- [ ] docs/sprints/sprint-19-dependencies.md présent.
- [ ] docs/sprints/sprint-19-build-artifacts.md présent.
- [ ] docs/sprints/sprint-20-release-readiness.md présent (Phase 3).
- [ ] roadmap.md mise à jour (section Sprint 20, Phase 3).

## D. Limites acceptées

- [ ] Cross-environnement non testé (build, artefacts).
- [ ] Licences/CVE non attestées localement.
- [ ] Reproductibilité pipeline : chemin canonique seul.
- [ ] Sourcemaps absentes (variabilité non exercée).

## E. Décision de version

- [ ] Version choisie (v0.11.3 patch ou v0.12.0 minor).
- [ ] package.json.version mis à jour.
- [ ] tests/version-metadata.test.ts alignés.
- [ ] Tag annoté créé.
- [ ] Push main + tag effectués.

## F. Trace écrite Go/No-Go

- [ ] Document « prêt pour release » créé (Phase 3).
- [ ] Décision humaine documentée (Go/No-Go).
- [ ] Commit + tag de clôture effectués.
