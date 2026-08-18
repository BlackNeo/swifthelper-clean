# Compte God Mode — v1.0.0 (Phase 1)

## Identité

| Champ | Valeur |
|---|---|
| Identifiant | `zsd` |
| Rôle | `god_mode` |
| PIN | haché (jamais en clair) |

## Hachage du PIN

- Algorithme : `SHA-256("swifthelper-clean:auth:v1:<pin>")`.
- Digest stocké : `c87ead7ede28ab5079a88884e26a47f05c248ed08c6aca7c255b30f19220bc8b`.

Le PIN n'est présent en clair ni dans `src/`, ni dans la documentation, ni dans
le script de seed (celui-ci lit `GOD_MODE_PIN` depuis l'environnement).

## Seed

`scripts/seed-god-mode.ts` émet l'enregistrement `users` (identifiant, rôle,
digest) en JSON. L'insertion réelle dans une table Supabase `users` nécessite
une autorisation réseau explicite (hors Phase 1).

## Accès

- Connexion : `zsd` + PIN de démonstration (fourni hors dépôt).
- Dashboard : `src/pages/GodModeDashboard.tsx` — métriques exactes + documentation
  du cœur de stratégie (Sentinel, Selector, Risk, Paper, ML).

Aucune exécution : `executionAllowed: false`, kill-switch/Risk/veto souverains,
aucun réseau, aucun ordre, aucun live.
