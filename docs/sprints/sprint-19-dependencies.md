# Sprint 19 — Revue et politique des dépendances

**Projet :** SwiftHelper Clean
**Référence publiée :** `v0.11.1` → commit `57d4c1789ac807d15aba902e462c3ef0049a0643` (Sprint 18)
**Branche de référence :** `main`
**Date :** 18 août 2026
**Statut :** Documentation de référence — **aucune dépendance modifiée**

---

## A. Inventaire des dépendances directes

### Production (`dependencies`) — 3

| Dépendance | Déclarée | Résolue (bun.lock) | Type | Rôle | Usage |
| --- | --- | --- | --- | --- | --- |
| `react` | `^18.3.1` | `18.3.1` | runtime | UI (composants, hooks) | `src/main.tsx`, `src/App.tsx` |
| `react-dom` | `^18.3.1` | `18.3.1` | runtime | UI (rendu DOM) | `src/main.tsx` |
| `@supabase/supabase-js` | `^2.49.1` | `2.112.3` | runtime **optionnel** | backend optionnel | `src/lib/supabase.ts` — client créé uniquement si `configured`, **jamais appelé** (aucun réseau) |

### Développement (`devDependencies`) — 5

| Dépendance | Déclarée | Résolue (bun.lock) | Type | Rôle | Usage |
| --- | --- | --- | --- | --- | --- |
| `vite` | `^6.1.0` | `6.4.3` | build | bundler / dev server | `vite.config.ts` |
| `typescript` | `^5.7.2` | `5.9.3` | build | typecheck strict | `tsc -b` (`build`, `lint`) |
| `@vitejs/plugin-react` | `^4.3.4` | `4.7.0` | build | React JSX / fast-refresh (Babel) | `vite.config.ts` |
| `@types/react` | `^18.3.18` | `18.3.31` | types | typages React | typecheck uniquement |
| `@types/react-dom` | `^18.3.5` | `18.3.7` | types | typages React DOM | typecheck uniquement |

### Dépendances transitives critiques (non exhaustif)

- **Build natif** : `esbuild` `0.25.12` (+ binaires `@esbuild/*` par plateforme) ; `rollup` `4.62.4` (+ binaires `@rollup/*` par plateforme) ;
- **React tooling** : Babel `7.29.x` (`@babel/core`, `@babel/traverse`, …) via `@vitejs/plugin-react` ; `react-refresh` `0.17.0` ;
- **Supabase (capacité réseau/WebSocket)** : `@supabase/realtime-js` `2.112.3` + `@supabase/phoenix` `0.4.5` ; `@supabase/{auth,functions,postgrest,storage}-js` `2.112.3` ;
- **Support navigateurs / build** : `browserslist`, `caniuse-lite`, `electron-to-chromium`, `node-releases` ; `postcss` `8.5.26`, `nanoid` `3.3.18`.

**Note** : aucune dépendance de test — `bun:test` est natif à Bun. Aucun lockfile concurrent (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`) : seul `bun.lock` existe.

## B. Classification des risques

- **Critiques** :
  - `react` / `react-dom` : cœur runtime de l'interface ;
  - `@supabase/supabase-js` : runtime optionnel doté d'une capacité réseau/WebSocket (voir ci-dessous) ;
  - `vite` / `esbuild` / `rollup` : chaîne de build, binaires natifs exécutés **au build uniquement**.
- **Sensibles par capacité** :
  - `@supabase/realtime-js` + `@supabase/phoenix` : WebSocket — **neutralisé** (le client n'est jamais appelé ; aucun `fetch`/WebSocket dans `src/`, vérifié par les scans RC) ;
  - `esbuild` / `rollup` (binaires natifs) : exécution de code au build, pas au runtime.
- **Potentiellement redondantes / à re-questionner** :
  - `@supabase/supabase-js` : **installé + importé mais non consommé** au runtime (backend optionnel documenté). Aucune suppression sans accord explicite.
- **Aucune dépendance directe manifestement inutilisée** par ailleurs.

## C. Licences et vulnérabilités (limites)

- `bun.lock` (format `lockfileVersion: 1`) **n'embarque pas de champ `license`** ni de métadonnée de vulnérabilité ;
- **aucune attestation locale** de licences ou de CVE n'est donc possible à partir de `package.json` + `bun.lock` seuls ;
- les licences des dépendances directes sont **conventionnellement MIT** (react, react-dom, supabase-js, vite, typescript, plugin-react, `@types/*`) — **à confirmer par les métadonnées de registry** ;
- tout audit (`bun audit`, `npm audit`) ou toute résolution de licence **nécessite un accès réseau** et requiert une **autorisation explicite distincte**, hors des règles actuelles du dépôt.

## D. Politique de dépendances (règles formelles)

1. **`bun.lock` = source de vérité** ; toute installation doit être gelée : `bun install --frozen-lockfile`.
2. **Aucune nouvelle dépendance** sans accord explicite du Product Conceptor.
3. **Aucune mise à jour de version** (dependencies ou devDependencies) sans accord explicite.
4. **Aucun nettoyage / suppression** de dépendance sans accord explicite.
5. **Tout audit de vulnérabilités ou de licences** doit être explicitement autorisé (accès réseau requis).

## E. Décisions documentées

- **`@supabase/supabase-js`** : **conservé** comme backend optionnel, encapsulé derrière `getBackendStatus` ; client créé uniquement à l'état `configured`, **aucun appel réseau au runtime**, aucun ordre, aucun live.
- **React 18.x** : **conservé en l'état** (React 19 hors périmètre actuel).
- **Outils de build** (`vite`, `esbuild`, `rollup`, `typescript`, Babel via `@vitejs/plugin-react`) : **conservés en l'état**, exécution **au build uniquement**, jamais au runtime.

## F. Limites ouvertes

- Licences / CVE **non attestées localement** (pas de champ `license` dans `bun.lock`) ;
- **reproductibilité de build non vérifiée** (Sprint 18 — axe build ⏳) ;
- **byte-stabilité de `dist/` non vérifiée** ;
- **aucun manifest de checksum** sur les artefacts de build.

## G. Garde-fous permanents

- Aucun réseau runtime, aucun live, broker ou ordre ;
- scheduler, worker, notifications et exports **désactivés** ;
- ML **non décisionnel** (disabled/shadow/paper-assisted/controlled-review uniquement) ;
- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto **souverains** ;
- `isolate/` **exclu** sans exception — jamais ouvert, modifié, stagé ou publié.
