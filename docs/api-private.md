# API privées — v1.0.0 (Phase 2)

## Périmètre

`src/lib/api-private.ts` décrit le contrat des API privées **réservées à
l'exécution d'ordres en live**. En v1.0.0, ces API sont **désactivées** :
paper-trading uniquement, aucun ordre réel.

## Garde-fous

- `executionAllowed: false` partout ;
- kill-switch actif par défaut ;
- Risk Engine et veto souverains.

Toute activation nécessite un environnement live distinct et une autorisation
explicite. Aucun ordre, aucun broker, aucun réseau n'est activé ici.

## Fournisseurs et clés

| Fournisseur | Variables d'environnement attendues |
|---|---|
| Binance | `PRIVATE_API_BINANCE_KEY`, `PRIVATE_API_BINANCE_SECRET` |
| OKX | `PRIVATE_API_OKX_KEY`, `PRIVATE_API_OKX_SECRET` |

Seuls les **noms** des variables sont référencés dans le code ; les valeurs ne
sont jamais lues ni stockées dans le dépôt.

## Accès par rôle

- `god_mode` : consultation de la configuration (fournisseurs, noms de
  variables, garde-fous).
- `admin`, `trader`, `viewer` : **aucun accès** (`getPrivateApiConfig` renvoie
  une liste vide).

## Limites

- Aucun appel réseau, aucune exécution, aucune persistance de clé.
- La protection réelle par secrets manager / coffre-fort est hors périmètre
  v1.0.0 et devra être traitée avec une autorisation réseau distincte.
