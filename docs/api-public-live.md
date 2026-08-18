# API publiques — données live (v1.0.0 — Phase 10)

## Objectif

Activer les appels réseau réels vers les **API publiques** de marché pour
récupérer les constantes en temps réel (prix, volumes, capitalisation,
indicateurs techniques). Aucune clé privée de broker n'est utilisée.

## Endpoints appelés

| Constante | Fournisseur | Endpoint (base + chemin) |
|---|---|---|
| Prix BTC/USDT | Binance | `https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT` |
| Volume BTC/USDT 24h | Binance | `https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT` |
| Capitalisation BTC | CoinGecko | `https://api.coingecko.com/api/v3/coins/bitcoin` |
| RSI (14) | Alpha Vantage | `https://www.alphavantage.co/query?function=RSI&symbol=BTC&interval=daily&time_period=14&series_type=close&apikey=…` |
| SMA (20) | Alpha Vantage | `https://www.alphavantage.co/query?function=SMA&symbol=BTC&interval=daily&time_period=20&series_type=close&apikey=…` |

## Constantes récupérées

- Binance : prix du ticker, volume 24h (paires `BTCUSDT`).
- CoinGecko : capitalisation de marché en USD.
- Alpha Vantage : dernière valeur de la série RSI (14) et SMA (20) — **exige
  une clé gratuite** ; sans clé, ces constantes sont marquées `skip` (valeur
  « — », aucun appel réseau).

## Garde-fous

`fetchLivePublicConstants()` — `src/lib/api-public.ts` :

- **Timeout** : 5 s par appel (`AbortSignal.timeout`, paramétrable).
- **Rate limiting** : **10 appels/minute** maximum, limiteur partagé au niveau
  module (protège réellement entre les rafraîchissements ; horloge injectable
  pour les tests). Avec 1 retry maximum, un rafraîchissement complet consomme
  au plus 10 appels.
- **Retry** : 1 relance par appel en cas d'échec réseau / timeout.
- **Fallback** : toute erreur (réseau, timeout, parsing, HTTP non-2xx) →
  valeur « — », statut `error`, jamais de throw vers l'UI.
- **Pas de clés privées** : uniquement des API publiques ; Alpha Vantage lit sa
  clé depuis l'appelant (env `VITE_ALPHAVANTAGE_API_KEY` côté UI), jamais
  stockée dans le code, jamais de clé de broker.
- Statut déclaré : `getPublicApiStatus()` reste `disabled` tant que l'appel
  n'est pas déclenché explicitement (opt-in).

## Rôles

Le filtrage par rôle reste assuré par `getPublicConstantsForRole` (côté
logique) : God Mode voit tout, Super-Admin/Admin voient +RSI, Pro/Trader voient
prix/volume/cap, Viewer voit la capitalisation seule.

## Exemption du scan RC (Phase 10 bis)

`src/lib/api-public.ts` (et `api-private.ts`) sont exemptés **uniquement** du
scan réseau de `tests/rc-guardrails.test.ts` (URLs/fetch autorisés). Les scans
secrets, SDK broker, ordres et automation (timers, live, aléa) restent
applicables : pas de clé, pas d'ordre, pas de `setTimeout`/`Date.now`.

## Utilisation prévue

```ts
const result = await fetchLivePublicConstants()
// result.constants : [{ id, label, provider, unit, value, status }, …]
```

La couche UI (affichage temps réel des valeurs) consommera ce résultat dans une
phase ultérieure — le composant d'affichage existant (`PublicConstantsPanel`)
reste inchangé dans cette phase.

## Références

- `src/lib/api-public.ts` (contrat + activation réseau)
- Tests : `tests/api-public.test.ts` (contrat), `tests/api-public-live.test.ts` (live, mocks)
