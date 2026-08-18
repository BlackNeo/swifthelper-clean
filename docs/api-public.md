# API publiques — v1.0.0 (Phase 2)

## Périmètre

`src/lib/api-public.ts` décrit le contrat des API publiques (constantes de
marché) **sans aucun appel réseau**. En v1.0.0, tous les fournisseurs sont
`disabled` et les valeurs affichées sont synthétiques (`—`), dans la continuité
du mode `demo-readonly` des providers existants.

## Fournisseurs documentés

| Fournisseur | Constantes | Endpoint (chemin relatif) |
|---|---|---|
| Binance | prix (`/api/v3/ticker/price`), volume 24h (`/api/v3/ticker/24hr`) | paths relatifs uniquement |
| CoinGecko | capitalisation (`/api/v3/coins/bitcoin`) | path relatif uniquement |
| Alpha Vantage | indicateurs techniques RSI / SMA (`/query`) | path relatif uniquement |

Aucun fournisseur n'est appelé : aucun `fetch`, aucune URL absolue, aucune clé.
Les endpoints sont des chemins relatifs documentaires.

## Accès par rôle

- `god_mode` : toutes les constantes (prix, volume, capitalisation, RSI, SMA).
- `super_admin` : capitalisation, prix, volume, RSI (SMA exclue).
- `admin` : capitalisation, prix, volume, RSI.
- `pro` : capitalisation, prix, volume (pas d'indicateurs).
- `trader` : capitalisation, prix, volume.
- `viewer` : capitalisation uniquement.

Le filtrage est fait côté logique (`getPublicConstantsForRole`) ; le front-end
n'est pas une source de confiance.

## Valeurs

Aucune donnée réelle n'est récupérée. Toute activation réelle nécessitera une
autorisation réseau explicite, un fournisseur configuré et des garde-fous de
fraîcheur/validation des réponses.
