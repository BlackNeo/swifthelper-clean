# Sprint 16 — Durcissement non exécutoire des contrats ControlledDemo et Paper Events

**Projet :** SwiftHelper Clean
**Version de référence :** `v0.9.0` — clôture Sprints 14/15
**Commit de référence :** `ffc82ba27f0786c61f616355b4592f7fd6a44521`
**Tag annoté :** `v0.9.0` → pointe sur `ffc82ba` (vérifié)
**Branche de référence :** `main`
**Statut :** Durcissement local, non exécutoire — aucune capacité live ajoutée

---

## 1. Contexte et limites ouvertes du Sprint 15

La clôture documentaire Sprints 14/15 (`v0.9.0`) a laissé deux limites connues,
documentées par les tests et non corrigées :

1. `isControlledDemoSafe()` n'évaluait pas `demo.status` : un démonstrateur
   `status: 'stopped'` était jugé sûr.
2. `createPaperEvent()` n'appliquait pas de validation runtime complète de
   `occurredAt` ni de `type` : une date illisible était acceptée telle quelle.

Le Sprint 16 ferme ces deux limites par un durcissement **purement additif et
fail-closed**, sans modification de comportement nominal et sans aucune capacité
d'exécution nouvelle.

---

## 2. Changement ControlledDemo

**Fichier :** `src/domain/demo-controls.ts` — fonction `isControlledDemoSafe()`.

- Le prédicat exige désormais `demo.status === 'ready'` (seul statut admis).
- Toute valeur absente, `null`, inconnue ou différente de `'ready'` (ex.
  `'stopped'`, `'paused'`) retourne `false` — fail-closed.
- Tous les autres contrôles sont strictement inchangés : mode `demo`, source
  `synthetic`, persistance `local-only`, au moins un garde-fou, tous les
  garde-fous `enforced`, au moins une feature, toutes `inactive`.
- Aucun type, aucune fixture (`src/data/demo-controls.ts` porte déjà
  `status: 'ready'`), aucun comportement de démarrage/arrêt (`App.tsx`) n'est
  modifié. Le prédicat reste une fonction pure.

**Tests :** `tests/demo-controls.test.ts` — les cas de garde-fous existants sont
conservés ; le test « comportement observé » (stopped jugé sûr) est remplacé par
les vérifications explicites : `ready` → sûr ; `stopped` → non sûr ; `status`
absent (via cast) → non sûr ; `status` inconnu (via cast) → non sûr.

---

## 3. Validation Paper Events

**Fichier :** `src/paper/paper-events.ts`.

- Nouvelle fonction pure exportée `validatePaperEventInput(type, occurredAt)`
  retournant `PaperEventInputIssue[]` (`'invalid-type' | 'missing-date' |
  'invalid-date'`), sans `throw` :
  - `type` valide uniquement s'il appartient strictement aux neuf valeurs de
    `paperEventTypes` ;
  - `occurredAt` valide uniquement s'il est une chaîne, non vide après trim,
    parseable et au format ISO 8601 complet
    `YYYY-MM-DDTHH:mm:ss(.fraction)?(Z|±HH:mm)`.
- Aucun timestamp n'est généré, aucun fallback dynamique, aucun `Date.now()`.
- `createPaperEvent()` retourne désormais `PaperEvent | null` : si
  `validatePaperEventInput` produit une issue, le retour est `null`.
- Sur entrée valide, la forme de l'événement est strictement conservée :
  identifiant déterministe, sanitisation de `reason`, `positionId` nullable,
  `executionAllowed: false`.
- `appendPaperEvent` reste append-only, sans exécution.

**Tests :** `tests/paper-events.test.ts` — les neuf types valides, le
déterminisme, la sanitisation, `positionId null`, `executionAllowed: false` et
l'append-only sont conservés ; le test d'acceptation de `'not-a-date'` est
remplacé par un test de rejet ; s'ajoutent les cas : type inconnu →
`invalid-type` et `null` ; `occurredAt` vide ou blanc → `missing-date` et `null` ;
date non parseable → `invalid-date` et `null` ; date parseable mais non ISO
strict → `invalid-date` et `null` ; date ISO valide → événement valide.

---

## 4. Convention fail-closed sans exception

Le codebase n'introduit aucune exception dans `src/` (aucune instruction
`throw`). La convention reste le retour typé fail-closed, cohérente avec
`validateAuditEvent` et `validateNotificationIntent` : validation → liste
d'issues → décision de l'appelant. `createPaperEvent` suit cette convention en
retournant `null` sur entrée invalide.

---

## 5. Appelants Paper Engine adaptés

**Fichier :** `src/paper/paper-engine.ts`.

- Tous les appels à `createPaperEvent` passent par un helper local `eventList`
  qui transforme `null` en liste vide (`[]`) :
  - l'événement invalide n'est **pas** ajouté au journal ;
  - aucun fallback n'est fabriqué, aucune date n'est générée, aucune exception
    n'est levée ;
  - le statut fail-closed du plan, de la position et des événements est
    préservé ;
  - la logique de marché, sizing, risk, SL/TP et kill-switch est inchangée.
- Les valeurs produites par le Paper Engine étant toutes valides (ISO strict
  `candle.timestamp`), les chemins nominaux existants restent strictement
  équivalents (vérifié par les tests de simulation inchangés).

---

## 6. Invariants maintenus

- `executionAllowed: false` littéral sur toute sortie ;
- kill-switch, Risk Engine et veto souverains ;
- RBAC et ControlledDemo non assouplis (le durcissement les renforce) ;
- aucun broker, ordre, SDK exchange, client fournisseur actif, réseau, URL,
  fetch, WebSocket ou dépendance nouvelle ;
- aucun scheduler, worker, cron, timer, aléa ou horloge système ;
- ML limité à disabled/shadow, jamais décisionnel ;
- notifications et exports désactivés ;
- `isolate/` non suivi, hors périmètre absolu, jamais ouvert.

---

## 7. Tests, résultats et compteurs

| Commande | Résultat |
| --- | --- |
| `bun tsc -b --noEmit` | ✅ exit 0 |
| `bun run lint` | ✅ exit 0 |
| `bun test` | ✅ **424 pass / 0 fail / 1 705 assertions / 19 fichiers** |
| `bun test tests/rc-guardrails.test.ts` | ✅ 13 pass / 0 fail / 41 assertions |
| `bun test tests/demo-controls.test.ts tests/paper-events.test.ts` | ✅ 37 pass / 0 fail / 116 assertions |
| `git diff --check` | ✅ exit 0 |
| `git diff --stat src/` | ✅ limité aux 3 modules autorisés |
| `git status --short` | ✅ uniquement les fichiers autorisés + `isolate/` |

Évolution par rapport à `v0.9.0` (416 tests / 1 667 assertions) :
**+8 tests, +38 assertions** — `tests/demo-controls.test.ts` (11 → 14 tests) et
`tests/paper-events.test.ts` (18 → 23 tests). Aucun test existant supprimé
hormis le remplacement des deux tests « comportement observé » par leurs
équivalents de durcissement.

---

## 8. Go / No-Go

- **Go** : durcissement local, non exécutoire, tests verts, `src/` limité aux
  trois modules autorisés (`demo-controls.ts`, `paper-events.ts`,
  `paper-engine.ts`).
- **No-Go permanent** : aucun Go live, trading réel, broker, ordre, réseau,
  scheduler/worker, notification/export ou ML décisionnel.
- La clôture Git (commit, tag, push) reste soumise à une décision humaine
  explicite et séparée.

---

## 9. Restauration non destructive

Point de restauration : tag annoté `v0.9.0` → `ffc82ba27f0786c61f616355b4592f7fd6a44521`.

Procédure (identique au §6 du document RC) : `git fetch origin`, vérification de
`git status`, `git checkout --detach v0.9.0` (ou hotfix depuis le tag),
`bun install --frozen-lockfile`, `bun tsc -b --noEmit`, `bun test`,
`bun run build`, vérification des invariants. Aucune réécriture d'historique ;
`isolate/` préservé.

---

## 10. Exclusions

- `isolate/` : non suivi, hors périmètre absolu, jamais ouvert, modifié, stagé,
  supprimé ou publié.
- `src/` hors `demo-controls.ts`, `paper-events.ts`, `paper-engine.ts` :
  aucun changement (types, configs, `App.tsx`, Risk, ML, RBAC…).
- `package.json`, `bun.lock`, configurations, README, `public/` : inchangés.
- Aucune dépendance ajoutée ; aucun `Date.now()`, aucun `Math.random()`.
- Aucune promesse de live, de trading réel ou de déploiement.

---

## Conclusion

Le Sprint 16 est un durcissement **local, non exécutoire et fail-closed** des
contrats ControlledDemo et Paper Events, fermant les deux limites documentées
au Sprint 15 sans changer les invariants de sécurité. Le projet reste un
prototype observe-only / paper-only : kill-switch, Risk Engine et veto
souverains, ML strictement contrôlé, `executionAllowed: false` partout.