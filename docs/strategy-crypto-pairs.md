# Page des paires stratégies/crypto — v1.0.0, Phase 13

**Projet :** SwiftHelper Clean
**Référence :** `main = v1.0.0^{} = 8eaef2b69aab4e6a5595c088fa8998506751fc2c`
**Nature :** page publique de l'ensemble des paires stratégies/crypto.

---

## 1. Objectif

Afficher l'ensemble des **16 paires stratégies/crypto** (8 actifs sélectionnés × 2 stratégies
adaptées) avec leurs KPI (risque par trade, lookback, trades parallèles) sur une page publique
`/strategy-crypto-pairs`.

## 2. Fichiers créés

| Fichier | Rôle |
| --- | --- |
| `src/lib/strategy-crypto-pairs.ts` | Dérivé déterministe de `src/lib/strategies.ts` : 16 paires, `synthetic: true`, validité vérifiée (`strategyCryptoPairsAreValid()`). |
| `src/pages/StrategyCryptoPairsPage.tsx` | Page publique (header, grille de 16 cartes, tableau des KPI, note de périmètre). |
| `src/components/StrategyCryptoPairsTable.tsx` | Tableau (actif, stratégie, risque, lookback, trades parallèles). |
| `src/components/StrategyCryptoPairCard.tsx` | Carte d'une paire actif × stratégie. |

Route : `/strategy-crypto-pairs` → `StrategyCryptoPairsPage` (publique). Liens ajoutés dans la
landing page et dans la page des 30 paires (navigation croisée).

## 3. Couverture

8 actifs (BTC/USDT, ETH/USDT, SOL/USDT, BNB/USDT, XRP/USDT, ADA/USDT, DOGE/USDT, AVAX/USDT)
× 2 stratégies chacun (trend-following, mean-reversion, breakout, momentum) = **16 paires**,
chacune avec risque par trade, fenêtre de lookback et plafond de trades parallèles — cohérent
avec `src/lib/strategies.ts` (source de vérité unique, vérifié par test).

## 4. Données live vs synthétiques

- **Page actuelle** : données **synthétiques marquées**, aucune lecture réseau, aucun aléa.
- **Données live réelles** : activation humaine explicite (Phase 10), hors de ce périmètre.

## 5. Garde-fous

- Aucun ordre, aucune exécution, `executionAllowed: false`.
- Config documentaire : toute modification des constantes de stratégies nécessite un nouveau
  tag et un réalignement package.json (gouvernance Sprint 17).
- Aucune URL, aucun `fetch`, aucun timer, aucun aléa dans les fichiers de la page (vérifié par test).

## 6. Fichiers modifiés / créés

- Créés : `src/lib/strategy-crypto-pairs.ts`, `src/pages/StrategyCryptoPairsPage.tsx`,
  `src/components/StrategyCryptoPairsTable.tsx`, `src/components/StrategyCryptoPairCard.tsx`,
  `tests/strategy-crypto-pairs.test.ts`, ce document.
- Modifiés : `src/App.tsx` (routes publiques), `src/pages/LandingPage.tsx` (liens),
  `src/styles.css` (styles scp).
- Inchangés : `bun.lock`, `package.json`, `src/` métier.
