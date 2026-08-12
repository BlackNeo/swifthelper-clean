# Sprint 02 — Tests reproductibles du socle

**Projet :** SwiftHelper Clean
**Version cible :** `v0.1.2`
**Branche :** `main`
**Nature :** validation reproductible du socle technique, sans fonctionnalité métier.

## 1. Objectif

Vérifier que le socle SwiftHelper Clean est installable, compilable, lintable et accessible dans Freebuff, tout en conservant le comportement Supabase optionnel de `v0.1.1`.

Aucune fonctionnalité métier n’est ajoutée ou activée dans ce sprint.

## 2. Point de départ

- Tag de départ : `v0.1.1`.
- Commit de départ : `c100006f1697e16709275ca533deb97c587539be`.
- Branche : `main`.
- Working tree de départ : aucun changement source ni fichier staged ; `docs/roadmap.md` était déjà non commité comme documentation de la roadmap précédente.
- Stack conservée : React, TypeScript strict, Vite, Bun et Supabase Cloud optionnel.

## 3. Commandes exécutées

### Installation

```bash
bun install --frozen-lockfile
```

**Résultat : réussi.**

- Bun a vérifié 81 installations sans changement.
- Aucun changement du lockfile n’a été détecté.
- Aucune dépendance nouvelle n’a été ajoutée.

### Build

```bash
bun run build
```

**Résultat : réussi.**

- `tsc -b` passe en TypeScript strict.
- Vite produit une sortie statique dans `dist/`.
- 72 modules ont été transformés.
- Aucun fichier source n’a été généré ou modifié par le build.

### Lint

```bash
bun run lint
```

**Résultat : réussi.**

Le script existant de `package.json` exécute `tsc -b --noEmit`.

### Tests disponibles

Aucun script `test` ni framework de test n’existe dans `package.json` ou dans l’arborescence actuelle. Aucun framework de test n’a été ajouté pour ce sprint.

Une vérification ciblée Bun a été exécutée sur la fonction pure `getBackendStatus`. Elle n’a affiché aucune valeur d’URL ou de clé.

## 4. Matrice Supabase

La matrice suivante a été exécutée avec des valeurs de test non secrètes uniquement pour le cas configuré :

| Cas | Résultat obtenu | Client utilisable attendu |
|---|---|---|
| Aucune variable | `not_configured` | Non |
| URL seule | `incomplete` | Non |
| Clé seule | `incomplete` | Non |
| URL vide | `incomplete` | Non |
| Clé vide | `incomplete` | Non |
| URL non HTTPS | `incomplete` | Non |
| URL HTTPS + clé de test non secrète | `configured` | Oui, sans appel réseau métier |

La logique vérifiée est centralisée dans `src/lib/backend-status.ts`. `src/lib/supabase.ts` ne crée le client que pour l’état `configured`.

Les valeurs de test n’ont pas été écrites dans les logs, la documentation ou le dépôt. Aucun appel réseau Supabase, aucune authentification et aucune donnée métier n’ont été réalisés.

## 5. Résultat du preview

Commande configurée et exécutée par le runner Freebuff :

```bash
bun run dev -- --host 0.0.0.0
```

Résultat du runner :

- sandbox : démarré et disponible ;
- serveur : `running` ;
- écoute : `listening` ;
- port Freebuff : `5173` ;
- statut HTTP : `200` ;
- Vite : prêt ;
- écoute réseau : binding `0.0.0.0` confirmé dans les logs Vite ;
- commande d’installation configurée : `bun install` ;
- commande de build configurée : `bun run build`.

Le runner Freebuff a fourni une URL proxy dynamique. Elle n’est pas enregistrée dans le dépôt et aucune URL publique n’est inventée.

L’inspection visuelle automatisée n’est pas disponible dans cet environnement. Le rendu est néanmoins cohérent avec `src/App.tsx` et le statut HTTP `200` confirme que le frontend répond. Aucune réussite visuelle supplémentaire n’est simulée.

## 6. Résultat build et lint

- Installation gelée : réussie.
- Build TypeScript/Vite : réussi.
- Lint TypeScript strict : réussi.
- Lockfile : inchangé.
- Dépendances : inchangées.
- Configuration Vite : inchangée.
- Stack : inchangée.

## 7. Tests automatisés ou manuels

Tests automatisés du dépôt : aucun framework ni script `test` présent.

Vérifications manuelles et ciblées réalisées :

- inspection du script `package.json` ;
- matrice pure des sept états Supabase avec Bun ;
- vérification de l’absence d’initialisation pour les états invalides par lecture du code conditionnel ;
- démarrage Freebuff ;
- vérification `running`, `listening`, port `5173` et HTTP `200` ;
- contrôle de `git diff --check` après documentation.

## 8. Sécurité

Contrôles réalisés sans ouvrir ni afficher de secret :

- aucun secret ajouté ;
- aucun fichier `.env` ajouté ;
- aucune clé API ajoutée ;
- aucune vraie URL Supabase ajoutée ;
- aucun token ajouté ;
- aucune valeur de production utilisée ;
- aucun exchange connecté ;
- aucun appel réseau métier réalisé.

Les fichiers `.env` réels restent interdits au commit. Seuls les noms de variables documentés et les valeurs de test éphémères non secrètes ont été utilisés hors du dépôt.

## 9. Fonctionnalités non implémentées

Le Sprint 02 n’ajoute ni n’active :

- groupes ;
- rôles ;
- sessions métier ;
- authentification métier ;
- Machine Learner ;
- scheduler ;
- worker ;
- notifications ;
- exports nocturnes ;
- exchange ;
- trading ;
- stratégie financière ;
- portefeuille métier ;
- automatisation ;
- Convex ;
- backend local.

Le trading réel reste interdit.

## 10. Fichiers modifiés

Fichiers documentaires modifiés ou ajoutés dans cette opération :

- `docs/sprints/sprint-02-tests.md` : résultats détaillés des vérifications Sprint 02 ;
- `docs/roadmap.md` : statut de `v0.1.2` marqué « en cours ».

Aucun fichier applicatif, aucune dépendance, aucun fichier de configuration et aucun lockfile n’a été modifié.

## 11. Questions et blocages

- Aucun blocage applicatif identifié.
- Aucun blocage Freebuff identifié lors du démarrage : le preview est prêt et répond en HTTP `200`.
- Limite documentée : aucune inspection visuelle automatisée n’est disponible dans l’environnement ; la vérification repose sur le statut du runner, les logs Vite, le code source et la réponse HTTP.
- Aucun sprint futur n’est lancé automatiquement.
- La confirmation utilisateur de fermeture, le commit et le tag `v0.1.2` restent à venir.

## 12. Critères d’acceptation

| Critère | Résultat |
|---|---|
| `bun install --frozen-lockfile` | Réussi |
| Lockfile inchangé | Confirmé |
| `bun run build` | Réussi |
| TypeScript strict | Réussi |
| `bun run lint` | Réussi |
| Matrice Supabase | Réussie, sept cas vérifiés |
| Preview Freebuff | Prêt |
| Écoute `0.0.0.0` | Confirmée par les logs Vite |
| Port `5173` | Confirmé |
| HTTP `200` | Confirmé |
| Secrets et fichiers `.env` | Aucun ajouté |
| Fonctionnalités métier | Aucune ajoutée |
| Déploiement | Non effectué |
| État Git | Vérifié sans stage ni commit |

**PRÊT POUR CONFIRMATION DE FERMETURE v0.1.2**

Cette décision ne ferme pas encore `v0.1.2`. Elle autorise uniquement la demande de confirmation utilisateur avant tout stage, commit ou tag.
