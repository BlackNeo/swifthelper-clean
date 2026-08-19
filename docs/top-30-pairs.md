# Page des 30 paires choisies — v1.0.0, Phase 13

**Projet :** SwiftHelper Clean
**Référence :** `main = v1.0.0^{} = 8eaef2b69aab4e6a5595c088fa8998506751fc2c`
**Nature :** page publique de l'univers des 30 paires crypto/USD sélectionnées.

---

## 1. Objectif

Afficher les **30 paires crypto/USD choisies** (classées par momentum, avec classe de volume)
sur une page publique `/top-30-pairs`, avec un prix de référence **synthétique** marqué.

## 2. Fichiers créés

| Fichier | Rôle |
| --- | --- |
| `src/lib/top30-pairs.ts` | Données pures et déterministes des 30 paires (rang 1–30, momentum, volume, prix de référence synthétique, `synthetic: true`). |
| `src/pages/Top30PairsPage.tsx` | Page publique (header, top 3 momentum en cartes, tableau complet, note de périmètre). |
| `src/components/Top30PairsTable.tsx` | Tableau des 30 paires (rang, paire, nom, momentum, volume, prix). |
| `src/components/Top30PairCard.tsx` | Carte d'une paire (utilisée pour les 3 premières). |

Route : `/top-30-pairs` → `Top30PairsPage` (publique). Liens ajoutés dans la landing page.

## 3. Univers (extrait)

BTC/USD, ETH/USD, SOL/USD, BNB/USD, XRP/USD, ADA/USD, DOGE/USD, AVAX/USD, LINK/USD,
DOT/USD, POL/USD, LTC/USD, UNI/USD, ATOM/USD, XLM/USD, NEAR/USD, APT/USD, ARB/USD, OP/USD,
FIL/USD, ICP/USD, TRX/USD, SHIB/USD, TON/USD, SUI/USD, INJ/USD, PEPE/USD, WIF/USD, AAVE/USD,
MKR/USD — soit exactement 30 paires, vérifié par `top30PairsAreValid()`.

## 4. Données live vs synthétiques

- **Page actuelle** : données **synthétiques marquées** (`synthetic: true`), aucune lecture
  réseau, aucun aléa — la page est publique, déterministe et testable.
- **Données live réelles** (Binance, CoinGecko, Alpha Vantage) : l'activation reste une
  décision humaine explicite (Phase 10), hors de ce périmètre. Les constantes live déjà
  branchées (`LiveConstantsPanel`) couvrent BTC (prix, volume, capitalisation, RSI, SMA).

## 5. Garde-fous

- Aucun ordre, aucune exécution, `executionAllowed: false`.
- Aucune URL, aucun `fetch`, aucun timer, aucun aléa dans les fichiers de la page (vérifié par test).
- Le cœur de stratégie (Sentinel/Selector/Risk) n'est pas divulgué : le classement est une
  config de paires documentaire.

## 6. Fichiers modifiés / créés

- Créés : `src/lib/top30-pairs.ts`, `src/pages/Top30PairsPage.tsx`,
  `src/components/Top30PairsTable.tsx`, `src/components/Top30PairCard.tsx`,
  `tests/top30-pairs.test.ts`, ce document.
- Modifiés : `src/App.tsx` (routes publiques), `src/pages/LandingPage.tsx` (liens),
  `src/styles.css` (styles top30).
- Inchangés : `bun.lock`, `package.json`, `src/` métier.
