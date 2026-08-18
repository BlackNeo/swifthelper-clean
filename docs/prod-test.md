# Déploiement en prod de test (v1.0.0 — Phase 9)

> **Périmètre borné** : ce document décrit la procédure de déploiement en
> « prod de test » (environnement VPS/Docker d'essai). **Aucun déploiement réel
> n'est effectué dans cette phase** : aucune activation réseau, aucune
> clé API utilisée, aucun ordre. Le guide complète `docs/deployment.md`
> (déploiement) et `docs/env.md` (variables d'environnement).

## Objectif

Mettre en service une instance **de test** du produit (front-end SaaS) sur un
VPS, avec Docker ou systemd, afin de valider le déploiement **avant toute
phase d'exécution réelle**. L'instance reste une démo : paper-trading
uniquement, aucun compte réel, aucun broker.

## Prérequis

- Un VPS (Linux, amd64) avec :
  - Docker + Docker Compose **ou** Bun ≥ 1.x (pour l'option systemd) ;
  - un reverse proxy (Caddy, Nginx ou Traefik) pour TLS ;
  - un accès SSH (pas de base locale : Supabase reste externe et optionnel).
- Le dépôt `swifthelper-clean` à jour (tag `v1.0.0` minimum).
- Un compte God Mode (`zsd`) pour les essais authentifiés.

## Variables d'environnement

Voir `docs/env.md` pour la liste complète. Pour la prod de test :

| Variable | Requise | Valeur prod-test |
|---|---|---|
| `NODE_ENV` | oui | `production` |
| `GOD_MODE_PIN` | oui (seed) | PIN God Mode (jamais en clair dans le dépôt) |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | non | vides → mode « backend non configuré » |
| `PRIVATE_API_*` (Binance, OKX) | non | **absentes** — clés privées inutilisées en v1.0.0 |

Règles :
- Aucune valeur de secret dans le dépôt ni dans ce guide.
- Les clés privées ne sont **jamais** déployées : elles restent réservées à un
  environnement live explicitement autorisé (hors périmètre).
- En prod de test, `executionAllowed` reste `false` partout (invariant).

## Build

```bash
bun install --frozen-lockfile   # politique Sprint 19 (gelée)
bun tsc -b --noEmit             # validation typecheck
bun run lint                    # validation lint
bun test                        # 579 pass / 0 fail (référence)
bun run build                   # génère dist/ (statique)
```

Le build produit un site statique dans `dist/` — aucun serveur n'est lancé par
le build. Vérifier la sortie avec `bun run preview` localement avant le
déploiement.

## Déploiement

### Option A — Docker Compose (recommandé)

```bash
scp docker-compose.yml Dockerfile .env.prod-test user@vps:/opt/swifthelper/
ssh user@vps 'cd /opt/swifthelper && docker compose up -d --build'
```

`docker-compose.yml` expose un seul service `app` (port 4173), avec
healthcheck et `restart: unless-stopped`. Le build multi-stage ne copie que
`dist/` (rien d'autre n'est exécuté).

### Option B — VPS + systemd (script)

```bash
ssh user@vps
git pull --ff-only              # depuis le dépôt
bun install --frozen-lockfile
bun tsc -b --noEmit && bun run lint && bun run build
systemctl restart swifthelper   # service pré-configuré (voir scripts/deploy.sh)
```

`scripts/deploy.sh` encapsule ces étapes (paramétré par `APP_DIR` et
`SERVICE_NAME`).

## Démarrage

- L'app écoute sur le port **4173** (`vite preview --host 0.0.0.0` dans le
  conteneur) — jamais sur 80/443 directement.
- Le reverse proxy (Caddy/Nginx) termine le TLS et reverse-proxie vers 4173.
- Vérifier le healthcheck (`docker compose ps`) puis :
  - `/` → landing page publique ;
  - `/login` → authentification PIN (essai `zsd` + PIN God Mode) ;
  - `/dashboard/*` → dashboards par rôle ;
  - `/audit`, `/demo` → pages publiques.

## Garde-fous de la prod de test

- **Pas de live** : aucun ordre réel, aucun broker, aucun compte client.
- `executionAllowed: false` partout (invariants Risk Engine et sessions).
- `killSwitchActive: true`, `riskVetoSovereign: true` (souverains).
- **Aucun réseau sortant** depuis l'app : pas de lecture des API publiques
  (fournisseurs en statut `disabled`), pas de clés privées.
- Scheduler/worker/notifications/exports désactivés ; ML non décisionnel.
- Les sessions de test restent des simulations locales (paper-trading).

## Surveillance

- Logs : `docker compose logs -f app` (ou `journalctl -u swifthelper`).
- Métriques de l'hôte : CPU/mémoire du conteneur (`docker stats`).
- Métriques produit : pages `/dashboard/realtime` et `/dashboard/stats`
  (contrat : zéros tant qu'aucune exécution).
- Alerte simple : surveiller le healthcheck et l'espace disque.

## Rollback

- Docker : `docker compose up -d --build --force-recreate` revient à la
  version précédente si le tag est conservé localement ; sinon `git checkout
  <tag-précédent> && docker compose up -d --build`.
- systemd : rejouer `scripts/deploy.sh` sur un tag antérieur.
- La politique `--frozen-lockfile` garantit que `bun.lock` n'est jamais
  modifié au déploiement : un rollback ne change pas les dépendances.
- En cas d'incident : couper le reverse proxy (arrêt propre), diagnostiquer
  sur les logs, puis revenir au dernier tag vert (`v1.0.0`).

## Limites acceptées

- Aucune donnée réelle (API publiques en contrat, zéro trade).
- Aucun TLS automatique documenté pour la prod de test (à configurer).
- Cross-environnement non testé ; licences/CVE attestées uniquement via
  `bun audit` (0 vulnérabilité au moment de v1.0.0).

## Références

- `docs/deployment.md` (procédure générale), `docs/env.md` (variables)
- `scripts/deploy.sh`, `Dockerfile`, `docker-compose.yml`
- `docs/test-sessions.md` (sessions de test en simulation)
- Tests : `tests/deployment.test.ts`, `tests/prod-test.test.ts`
