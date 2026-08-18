# Sprint 19 — Déterminisme du build et artefacts

**Projet :** SwiftHelper Clean
**Référence publiée :** `v0.11.1` → commit `57d4c1789ac807d15aba902e462c3ef0049a0643` (Sprint 18)
**Branche de référence :** `main`
**Date :** 18 août 2026
**Statut :** Vérification locale du déterminisme du build — **aucune dépendance ni source modifiée**

---

## A. Contexte et objectif

- Le Sprint 18 a renforcé la **reproductibilité locale** (tests de déterminisme Sentinel/Selector/Risk) et a laissé la **reproductibilité de build** « ⏳ non vérifiée » (`docs/sprints/sprint-18-reproducibility.md`, RC §11).
- Les Phases 1 et 2 du Sprint 19 ont produit l'inventaire des dépendances et leur politique (`docs/sprints/sprint-19-dependencies.md`).
- **Objectif de cette Phase 3** : mesurer empiriquement le déterminisme de `bun run build` et de `dist/`, produire un checksum, et documenter les limites (byte-stabilité, sourcemaps, hashes).

## B. Méthodologie

- Deux builds successifs, avec `dist/` **nettoyé entre les deux** (`rm -rf dist/`).
- Commande de build : `bun run build` = `tsc -b && vite build` (Vite `6.4.3`, TypeScript strict).
- Comparaison **structurelle** (liste des fichiers/répertoires) puis **byte-à-byte** (`diff -r`).
- **Checksum** : manifest SHA-256 des fichiers de `dist/`, triés par nom, comparé entre les deux builds.
- Environnement : même machine Linux, même `node_modules` (lockfile gelé), aucune variable d'environnement Supabase requise.

## C. Résultats

### Structure de `dist/` (identique sur les deux builds)

```
dist/index.html
dist/favicon.svg
dist/assets/index-Bdmfp7WH.css
dist/assets/index-DLumcSyW.js
```

4 fichiers, aucun répertoire supplémentaire, **aucun sourcemap** (`.map` absent — Vite configuré par défaut sans `build.sourcemap`).

### Comparaison des deux builds

| Contrôle | Résultat |
| --- | --- |
| Mêmes fichiers / répertoires | ✅ identique |
| Noms hashés des assets | ✅ identiques (`index-Bdmfp7WH.css`, `index-DLumcSyW.js`) |
| Comparaison byte-à-byte (`diff -r`) | ✅ **aucune différence** |
| Manifest SHA-256 | ✅ **identiques** |

### Checksums SHA-256 (identiques pour build 1 et build 2)

| Fichier | SHA-256 |
| --- | --- |
| `assets/index-Bdmfp7WH.css` | `aaa1a48889586c62330b19ac558fc93373f5012cd3b820a7de183508fa054814` |
| `assets/index-DLumcSyW.js` | `dc94c900318a5407a8724d1793bf9709d183ec0db59efcfdeb8bf868f682b8f1` |
| `favicon.svg` | `b55fd45a13cbdd66a7d30023527ae22ee074c5e624eb10f3366a8d763ed073f8` |
| `index.html` | `c0e83bc03d27cc1e40fc9acd4f3f28a67ef532649891a5690c54e893f05ba312` |

## D. Analyse des différences

- **Aucune différence constatée** entre les deux builds, ni en structure, ni en contenu, ni en checksum.
- **Hashes de contenu** (`index-XXXX.css`/`index-XXXX.js`) : déterministes **à contenu identique**, mais ils **changent par conception** dès que le code source change — ils ne sont donc pas une preuve de stabilité à travers des versions de code différentes, seulement à source gelé.
- **Sourcemaps** : **non générées** dans la configuration actuelle (aucun `build.sourcemap`). Leur variabilité potentielle (chemins absolus, `sourcesContent`, environnement) n'est donc pas exercée ici ; ce serait le principal facteur de non-déterminisme si elles étaient activées.
- **Aucun timestamp/banner/commentaire variable** détecté dans la sortie.

## E. Limites documentées

- **Reproductibilité de build** : ✅ **vérifiée dans cet environnement** (2 builds identiques) — mais **non testée cross-OS, cross-machine ou cross-version Node/Bun**.
- **Byte-stabilité de `dist/`** : ✅ **confirmée dans cet environnement**, à source et lockfile gelés ; **non garantie** hors de cet environnement.
- **Checksum** : ✅ **manifest stable** pour un état de source donné ; à recalculer à chaque changement de source.
- **Non couvert** : builds sur macOS/Windows, autres versions de Node/Bun, activation des sourcemaps, CI/hosting externe.

## F. Recommandations

- Le build étant déterministe dans cet environnement :
  - documenter ce statut (fait ici) et **ne pas** désactiver les sourcemaps en production — elles sont **déjà absentes** par défaut ;
  - conserver les hashes de contenu Vite (cache-busting) ;
  - si une **garantie cross-environnement** est requise, rejouer la même procédure sur une seconde machine/OS (nécessite une autorisation explicite distincte).
- Conserver un manifest SHA-256 de `dist/` à chaque build de référence, généré localement, sans réseau.

## G. Garde-fous permanents

- Aucun réseau runtime, aucun live, broker ou ordre ;
- scheduler, worker, notifications et exports **désactivés** ;
- ML **non décisionnel** ;
- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto **souverains** ;
- `isolate/` **exclu** sans exception — jamais ouvert, modifié, stagé ou publié.
