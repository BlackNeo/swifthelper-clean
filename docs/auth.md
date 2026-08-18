# Authentification par PIN — v1.0.0 (Phase 1)

## Périmètre

- `src/lib/auth.ts` : hachage du PIN, connexion, déconnexion, rate limiting.
- `src/lib/users.ts` : répertoire des utilisateurs et hiérarchie des rôles.
- `src/contexts/AuthContext.tsx` : session React (contexte + provider).
- `src/pages/LoginPage.tsx` : formulaire identifiant + PIN (8 chiffres, masqué).

## Hachage du PIN

- Algorithme : SHA-256 via Web Crypto (`crypto.subtle.digest`), sel constant
  `swifthelper-clean:auth:v1`.
- Aucun PIN n'est stocké en clair dans `src/` ou dans la documentation : seuls
  les digests hexadécimaux sont embarqués (`src/lib/users.ts`).
- Limite assumée : ce n'est **pas** bcrypt/argon2. Ces bibliothèques ne sont
  pas installées et leur ajout est interdit sans accord explicite. Pour un PIN
  à 8 chiffres, la défense opérationnelle principale est le rate limiting.

## Rate limiting

- 5 tentatives échouées maximum par fenêtre de 60 secondes, par identifiant.
- Une connexion réussie réinitialise le compteur.
- L'horloge est injectée (`nowMs`) dans la logique pure ; seule la couche React
  fournit l'heure réelle via `new Date().getTime()`.

## Sessions

- Sessions **en mémoire uniquement** (aucune persistance, aucune écriture,
  aucun réseau). Elles sont réinitialisées au rechargement de la page.

## « Endpoints » — absence de serveur d'exécution

Cette base est une SPA Vite : il n'y a pas de serveur HTTP exposant
`POST /auth/login` ni `/metrics/*`. Les endpoints demandés sont exprimés comme
fonctions pures (`src/lib/auth.ts`, `src/lib/metrics.ts`) et peuvent être
transposés sur un backend (Supabase Auth / Edge Functions) dans une phase
ultérieure nécessitant une autorisation réseau explicite.

## Comptes de démonstration

| Identifiant | Rôle | PIN |
|---|---|---|
| `zsd` | `god_mode` | fourni hors dépôt (voir `docs/god-mode.md`) |
| `admin-demo` | `admin` | fourni hors dépôt |
| `trader-demo` | `trader` | fourni hors dépôt |
| `viewer-demo` | `viewer` | fourni hors dépôt |

Les PIN de démonstration sont fournis à l'opérateur hors du dépôt ; le code ne
conserve que leurs hachages.
