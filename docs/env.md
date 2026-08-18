# Variables d'environnement — v1.0.0 (Phase 3, bornée)

Aucune valeur de secret n'est documentée ici : uniquement les **noms** de
variables. Les valeurs sont fournies par l'exploitant (fichier `.env` local
non commité, secrets manager, UI Keys de la plateforme) et **jamais** dans le
dépôt.

## Variables requises (production)

| Variable | Requise (prod) | Défaut | Usage |
|---|---|---|---|
| `NODE_ENV` | oui | `development` | `production` en production (minification, comportements serveur). |
| `GOD_MODE_PIN` | oui (compte God Mode) | aucun | PIN code 8 chiffres du compte God Mode ; lue par `scripts/seed-god-mode.ts` pour émettre le hachage (jamais en clair dans le dépôt). |
| `VITE_SUPABASE_URL` | non (backend optionnel) | vide | URL du projet Supabase (variable **Vite**, résolue au build). |
| `VITE_SUPABASE_ANON_KEY` | non (backend optionnel) | vide | Clé anon Supabase (variable **Vite**, résolue au build). |

> Les variables Supabase consommées par l'application sont préfixées
> `VITE_` (`src/lib/supabase.ts`). Les formes `SUPABASE_URL` /
> `SUPABASE_ANON_KEY` (sans préfixe) ne sont **pas lues** par le code actuel ;
> elles sont listées à titre documentaire dans certains documents.

## Variables API privées (live uniquement, non utilisées en v1.0.0)

| Variable | Requise (prod) | Défaut | Usage |
|---|---|---|---|
| `PRIVATE_API_BINANCE_KEY` | non (live uniquement) | vide | Clé API Binance — **désactivée en v1.0.0**, aucun ordre réel. |
| `PRIVATE_API_BINANCE_SECRET` | non (live uniquement) | vide | Secret API Binance — **désactivé en v1.0.0**. |
| `PRIVATE_API_OKX_KEY` | non (live uniquement) | vide | Clé API OKX — **désactivée en v1.0.0**. |
| `PRIVATE_API_OKX_SECRET` | non (live uniquement) | vide | Secret API OKX — **désactivé en v1.0.0**. |

Ces clés ne sont **jamais** lues ni utilisées par le runtime v1.0.0 :
`executionAllowed: false`, kill-switch et Risk/veto souverains, paper-trading
uniquement. Leur activation exigerait un environnement live explicitement
autorisé (décision humaine distincte).

## Règles

- Aucune valeur de secret dans le code, les docs, les tests ni les commits.
- `.env*` non commités (hors dépôt).
- Variables Vite (`VITE_*`) résolues au build ; variables serveur (`NODE_ENV`,
  `PRIVATE_API_*`, `GOD_MODE_PIN`) résolues au runtime du conteneur.
- En cas de doute : valeur absente = fonctionnalité désactivée (fail-closed).
