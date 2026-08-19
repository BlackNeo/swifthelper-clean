# Guide de déploiement — v1.0.0 (correctif production)

Ce guide décrit le déploiement en production de test et la procédure Dokploy
exacte. L'application est un **front-end statique** (Vite + React) : aucun
serveur applicatif Node/Bun métier, aucune base de données locale (Supabase
reste externe et optionnel). Le conteneur exécute un **serveur statique de
production natif Bun** (`server.ts`) qui sert `dist/` avec fallback SPA.

## 1. Prérequis

- Node.js 20+ / Bun 1.x (build) — l'image `oven/bun` embarque Bun.
- VPS Linux (Debian/Ubuntu) ou Docker ≥ 24 / Docker Compose ≥ 2, ou Dokploy.
- Un domaine et un reverse proxy (nginx/Caddy) pour exposer le port 4173 en
  HTTPS (recommandé en production).
- Aucune base de données locale requise : Supabase est externe et **optionnel**
  (backend non configuré = application fonctionnelle, fail-closed).

## 2. Variables d'environnement

Voir `docs/env.md` pour la liste complète.

- **Au build** (variables Vite) : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  — résolues par `vite build`, à fournir dans l'environnement de build.
- **Au runtime** : `PORT` (défaut 4173, fixé à 4173 par le Compose),
  `NODE_ENV=production`. `GOD_MODE_PIN` sert uniquement au seed God Mode
  (`scripts/seed-god-mode.ts`, hors conteneur). `JWT_SECRET` / `PIN_SALT` :
  réservés — le build v1.0.0 est un SPA statique (auth client-side, sel
  constant dans le code) ; aucun serveur ne les consomme encore. Ils se
  déclarent dans Dokploy (générés hors Git) pour ne jamais apparaître dans
  l'image, les logs ni le dépôt, et être prêts quand un backend signé existera.

Aucune valeur de secret n'est commitée. Utiliser un `.env` local non suivi,
le secrets manager de la plateforme ou les UI de gestion de clés.

## 3. Build

```sh
bun install --frozen-lockfile   # bun.lock = source de vérité (politique Sprint 19)
bun tsc -b --noEmit             # typecheck strict
bun run lint
bun test                        # suite complète, 0 fail attendu
bun run build                   # produit dist/ (statique)
```

Le build produit un site statique dans `dist/` et **se termine** : il ne
démarre aucun serveur. En production, `dist/` est servi par `server.ts`.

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

`Dockerfile` : multi-stage (build Bun → artefacts statiques + `server.ts`),
port 4173, `NODE_ENV=production`. Le **runtime ne contient ni `package.json`
ni `node_modules`** : il exécute `CMD ["bun", "server.ts"]` — le serveur
statique natif Bun (fallback SPA, aucun `bun run preview`, aucun `bun run dev`).
`docker-compose.yml` : service `app` seul (pas de base de données locale),
`PORT=4173` explicite, variables injectées depuis `.env`, healthcheck HTTP.

## 5. Démarrage

- Le conteneur écoute sur le port **4173** (`bun server.ts`, hôte 0.0.0.0).
- Reverse proxy : terminer TLS sur le port 4173 et rediriger vers l'application.
- Vérifier : page de connexion PIN accessible, dashboards par rôle, pages
  publiques (`/`, `/audit`, `/legal`, `/terms`, `/privacy`, `/contact`,
  `/demo`, `/top-30-pairs`, `/strategy-crypto-pairs`).
- Fallback SPA : toute route inconnue reçoit `index.html` (le routeur client
  fonctionne sur les deep links `/dashboard/...`).

## 6. Déploiement Dokploy (Docker Compose) — procédure exacte

Étapes strictes, dans l'ordre :

1. **Create Project** — nom : `swifthelper-clean`.
2. **Create Service → Compose → Docker Compose**.
3. **Provider : GitHub** ; **Repository : `BlackNeo/swifthelper-clean`** ;
   **Branch : `main`**.
4. **Compose Path : `./docker-compose.yml`**.
5. **Environment** — valeurs générées hors Git, jamais commitées ni loggées :
   - `JWT_SECRET` : chaîne aléatoire (ex. générée par `openssl rand -hex 32`) ;
   - `PIN_SALT` : chaîne aléatoire (ex. générée par `openssl rand -hex 16`) ;
   - `GOD_MODE_PIN` : PIN 8 chiffres du compte God Mode (seed, optionnel).
   - Note : ces variables sont déclarées pour ne jamais se retrouver dans
     l'image ni les logs ; le build v1.0.0 (SPA statique) ne les consomme pas
     encore au runtime (voir §2).
6. **Aucun Start Command manuel** : ne rien saisir dans le champ « Start
   Command » — le `CMD ["bun", "server.ts"]` du Dockerfile est utilisé tel quel.
7. **Deploy**.

Après déploiement :

- Onglet **Domains** : ajouter le domaine, sélectionner le **service `app`** et
  le **port 4173** (port du conteneur — voir `EXPOSE`/Compose ; c'est le port
  que le serveur `server.ts` écoute).
- Vérifier que le service est **Running** (aucun `restarting`), que les logs
  ne contiennent ni `Script not found` ni `bun run preview`, et que
  `GET /` répond **200** (landing / page de connexion).
- Contrôles rapides : `GET /demo` → 200 (page publique), `GET /dashboard` →
  200 (fallback SPA, puis redirection vers la connexion PIN).

## 7. Garde-fous (borné)

- Aucun live, aucun broker, aucun ordre réel : `executionAllowed: false`
  partout, paper-trading uniquement.
- Kill-switch, Risk Engine et veto souverains ; aucun contournement possible
  par la configuration.
- Aucune clé API privée utilisée en v1.0.0 ; activation live = décision
  humaine explicite + environnement distinct.
- Aucun scheduler, worker, notification/export ni ML décisionnel.
- Production : ni `bun run preview` ni `bun run dev` — uniquement le serveur
  statique natif `bun server.ts` (zéro dépendance runtime).
- `isolate/` exclu du périmètre ; aucune dépendance modifiée
  (`--frozen-lockfile`).
- Rollback : `git reset --hard <tag>` + rebuild (procédures Sprint 14).
