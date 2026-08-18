# Release v1.0.0 — SwiftHelper-clean

**Release initiale** du SaaS quant Swift Helper — version auditable d'un futur
produit de trading avec garde-fous permanents.

- **Version** : `1.0.0`
- **Type** : release initiale (major) — sortie de la série 0.x
- **Référence pré-clôture** : `main = v0.11.3^{} = 942b0175b42c6caebbffc7af03d398e85c835b86`
- **Statut** : clôturée par commit + tag annoté `v1.0.0` (Phase 6)

---

## 1. Nouvelles fonctionnalités

### Front-end SaaS
- **Authentification par PIN code** (8 chiffres, masqué, hashé SHA-256 + sel —
  jamais en clair) ; rate limiting 5 tentatives/minute ; compte God Mode
  `zsd` (PIN jamais stocké en clair, seed `scripts/seed-god-mode.ts`).
- **Rôles** : God Mode, Super-Admin, Pro, Trader, Viewer — hiérarchie stricte,
  capacités et métriques masquées selon le rôle (filtrage côté logique).
- **Dashboards par rôle** : God Mode (accès complet, calibrage, cœur de
  stratégie), Super-Admin (administration utilisateurs/rôles, reset PIN),
  Admin (paramétrage, go/no-go lecture seule), Pro (sélection de paires,
  go/no-go conseil, cooldown/freeze), Trader/Viewer (métriques limitées).
- **Landing page publique** (`/`) : présentation, fonctionnalités, pricing
  (Gratuit/Pro/Groupe-Entreprise — God Mode non affiché), documentation.
- **Pages obligatoires** : `/legal`, `/terms`, `/privacy`, `/contact` +
  bannière de consentement cookies (RGPD, localStorage).
- **Page d'audit** (`/audit`) : statut de conformité, rapports d'audit et de
  sécurité.

### Stratégies et machine
- **Stratégies par actif** : 8 actifs × 2 stratégies adaptées (trend-following,
  mean-reversion, breakout, momentum), KPI par combinaison (risque ≤ 2 %,
  lookback, trades parallèles 1–3).
- **Sélection des actifs** : 1 à 8 actifs classés par momentum (Selector),
  déterministe.
- **Trades en parallèle** : plafond global de 3.
- **Modes de fonctionnement** : inactif / conseil (défaut) / full-control
  (simulation, lancement **God Mode uniquement**) — `executionAllowed: false`
  dans tous les états.

### API
- **Publiques** (constantes) : Binance (prix, volume), CoinGecko
  (capitalisation), Alpha Vantage (RSI, SMA) — documentées, rôle-gatées,
  désactivées (aucun appel réseau en v1.0.0).
- **Privées** (ordres) : réservées au live, désactivées en v1.0.0 ;
  clés uniquement en variables d'environnement (`PRIVATE_API_*`) ; garde-fous
  `executionAllowed: false`, kill-switch et Risk/veto souverains ; God Mode
  seul consulte la configuration.

### Déploiement (préparé, borné)
- `scripts/deploy.sh` (VPS), `Dockerfile` (multi-stage), `docker-compose.yml`.
- Documentation : `docs/env.md`, `docs/deployment.md`.
- Aucun déploiement réel : activation réseau/live = décision humaine distincte.

## 2. Limites acceptées

- **Cross-environnement non testé** : build et artefacts vérifiés byte-stables
  localement uniquement (Sprint 19).
- **Licences/CVE** : attestées par audit ponctuel (Phase 5) mais non
  re-vérifiées en continu ; `bun.lock` (format v1) sans champ licence.
- **Reproductibilité pipeline** : chemin canonique seul (Sprint 18).
- **Sourcemaps absentes** : variabilité non exercée.
- **Backend Supabase optionnel** : non configuré par défaut (fail-closed) ;
  table `users` non créée (aucun réseau autorisé hors audit).
- **API publiques désactivées** : aucune donnée de marché réelle récupérée.

## 3. Garde-fous permanents

- Aucun réseau runtime, aucun live, aucun broker, aucun ordre réel.
- `executionAllowed: false` partout ; kill-switch, Risk Engine et veto souverains.
- Scheduler/worker/notifications/exports désactivés ; ML non décisionnel
  (disabled/shadow).
- RBAC strict, `ControlledDemo` inchangés, `isolate/` exclu.
- Politique de dépendances : `bun.lock` source de vérité, `--frozen-lockfile`,
  aucune ajout/mise à jour/suppression sans accord.

## 4. État des axes RC

| Axe | Statut |
|---|---|
| Déterminisme unitaire | ✅ (Sprint 18) |
| Reproductibilité pipeline | ✅ partiel — chemin canonique (Sprint 18) |
| Build | ✅ vérifié, byte-stable localement (Sprint 19) |
| Dépendances | ✅ inventaire + politique (Sprint 19) |
| Artefacts | ✅ checksum stable localement (Sprint 19) |
| Garde-fous (live/paper/demo/risk/kill-switch/RBAC) | ✅ testés (Sprints 14–16) |
| Tests globaux | ✅ 536 pass / 0 fail |

## 5. État des tests

- **536 pass / 0 fail / 2 149 assertions / 33 fichiers** (état final v1.0.0).
- `tests/rc-guardrails.test.ts` : 13 pass / 41 assertions (secrets, réseau,
  broker, ordres, live/automatisation, invariants).
- `tests/version-metadata.test.ts` : gouvernance verte en état `aligned`
  (`package.json.version = 1.0.0` = dernier tag `v1.0.0`).

## 6. Audit (Phase 5)

Voir `docs/audit-1.0.0.md` :
- **CVE** : `bun audit` → aucune vulnérabilité trouvée.
- **Licences** : 79 paquets installés, toutes permissives (MIT, ISC,
  Apache-2.0, BSD-3-Clause, 0BSD, CC-BY-4.0) — aucun copyleft.
- **Sécurité** : scans garde-fous verts, aucun secret dans `src/`, aucun
  appel réseau non autorisé.

## 7. Références

- Tags de release : `v0.11.0` … `v0.11.3`, puis `v1.0.0` (clôture).
- Documentation sprints : `docs/sprints/sprint-18-reproducibility.md`,
  `docs/sprints/sprint-19-dependencies.md`, `docs/sprints/sprint-19-build-artifacts.md`,
  `docs/sprints/sprint-20-release-readiness.md`.
- Documentation produit : `docs/auth.md`, `docs/roles.md`, `docs/god-mode.md`,
  `docs/landing.md`, `docs/audit.md`, `docs/strategies.md`, `docs/modes.md`,
  `docs/full-control.md`, `docs/api-public.md`, `docs/api-private.md`,
  `docs/security.md`, `docs/env.md`, `docs/deployment.md`.
