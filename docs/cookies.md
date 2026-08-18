# Consentement aux cookies — v1.0.0 (Phase 1 bis)

## Périmètre

- `src/components/CookieBanner.tsx` : bannière RGPD.
- `src/hooks/useCookieConsent.ts` : persistance du choix (localStorage).
- `src/lib/cookies.ts` : logique pure du consentement.

## Catégories

- **Nécessaires** : authentification et session — toujours actifs.
- **Statistiques** : analytics — seulement avec accord.
- **Marketing** : seulement avec accord.

## Affichage

Bannière sur toutes les pages publiques (`/`, `/login`, `/legal`, `/terms`,
`/privacy`, `/contact`, `/audit`). Absente des dashboards authentifiés.

## Stockage

Le consentement est conservé localement (clé `swifthelper-cookie-consent`) ;
aucune donnée n'est transmise à un tiers.
