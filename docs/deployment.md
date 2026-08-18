# Guide de déploiement — v1.0.0 (Phase 3, bornée)

Ce guide décrit la **préparation** au déploiement. Aucun déploiement réel n'a
été effectué dans cette phase ; aucune activation réseau, aucun live, aucune
clé API utilisée.

## 1. Prérequis

- Node.js 20+ / Bun 1.x (build) — l'image `oven/bun` embarque Bun.
- VPS Linux (Debian/Ubuntu) ou Docker ≥ 24 / Docker Compose ≥ 2.
- Un domaine et un reverse proxy (nginx/Caddy) pour exposer le port 4173 en
  HTTPS (recommandé en production).
- Aucune base de données locale requise : Supabase est externe et **optionnel**
  (backend non configuré = application fonctionnelle, fail-closed).

## 2. Variables d'environnement

Voir `docs/env.md` pour la liste complète.

- **Au build** (variables Vite) : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  — résolues par `vite build`, à fournir dans l'environnement de build.
- **Au runtime** : `NODE_ENV=production`, `GOD_MODE_PIN` (seed God Mode),
  `PRIVATE_API_*` (inutilisées en v1.0.0, live uniquement).

Aucune valeur de secret n'est commitée. Utiliser un `.env` local non suivi,
le secrets manager de la plateforme ou les UI de gestion de clés.

## 3. Build

```sh
bun install --frozen-lockfile   # bun.lock = source de vérité (politique Sprint 19)
bun tsc -b --noEmit             # typecheck strict
bun run lint
bun test                        # 530 pass / 0 fail attendus
bun run build                   # produit dist/ (statique, byte-stable localement)
```

Le build doit produire un site statique dans `dist/` et **se terminer** : il ne
démarre aucun serveur.

## 4. Déploiement

### Option A — VPS direct (`scripts/deploy.sh`)

Le script `scripts/deploy.sh` :

1. `git fetch` + `git pull --ff-only origin main` ;
2. `bun install --frozen-lockfile` ;
3. `bun tsc -b --noEmit` + `bun run lint` ;
4. `bun run build` ;
5. redémarrage du service web (`systemctl restart swifthelper-web`).

```sh
APP_DIR=/opt/swifthelper sh scripts/deploy.sh
```

### Option B — Docker / Docker Compose

```sh
docker compose up -d --build
```

`Dockerfile` : multi-stage (build Bun → artefacts statiques), port 4173,
`NODE_ENV=production`. `docker-compose.yml` : service `app` seul (pas de base
de données locale), variables injectées depuis `.env`.

## 5. Démarrage

- Le conteneur expose le port 4173 (`vite preview --host 0.0.0.0`).
- Reverse proxy : terminer TLS sur le port 4173 et rediriger vers l'application.
- Vérifier : page de connexion PIN accessible, dashboards par rôle, pages
  publiques (`/`, `/audit`, `/legal`, `/terms`, `/privacy`, `/contact`).

## 6. Garde-fous (borné)

- Aucun live, aucun broker, aucun ordre réel : `executionAllowed: false`
  partout, paper-trading uniquement.
- Kill-switch, Risk Engine et veto souverains ; aucun contournement possible
  par la configuration.
- Aucune clé API privée utilisée en v1.0.0 ; activation live = décision
  humaine explicite + environnement distinct.
- Aucun scheduler, worker, notification/export ni ML décisionnel.
- `isolate/` exclu du périmètre ; aucune dépendance modifiée
  (`--frozen-lockfile`).
- Rollback : `git reset --hard <tag>` + rebuild (procédures Sprint 14).
