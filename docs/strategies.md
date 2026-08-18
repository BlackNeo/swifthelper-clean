# Stratégies par actif, KPI et sélection — v1.0.0 (Phase 1 ter)

Contrat pur et déterministe (`src/lib/strategies.ts`), **sans réseau, sans aléa, sans
exécution**. Les 8 paires sont les paires synthétiques de `src/lib/machine.ts`.

## Stratégies disponibles

| Identifiant | Libellé |
|---|---|
| `trend-following` | Trend-following |
| `mean-reversion` | Mean-reversion |
| `breakout` | Breakout |
| `momentum` | Momentum |

## Deux stratégies par actif

Chaque actif retient **deux stratégies adaptées**, chacune avec ses KPI
(risque par trade en %, fenêtre de lookback en barres, nombre max de trades
parallèles pour cette combinaison).

| Actif | Stratégie 1 | KPI 1 (risque / lookback / trades) | Stratégie 2 | KPI 2 |
|---|---|---|---|---|
| BTC/USDT | trend-following | 1,5 % / 120 / 2 | mean-reversion | 1 % / 60 / 1 |
| ETH/USDT | breakout | 1,5 % / 90 / 2 | momentum | 1,25 % / 30 / 1 |
| SOL/USDT | momentum | 1,25 % / 30 / 1 | trend-following | 1,5 % / 120 / 2 |
| BNB/USDT | mean-reversion | 1 % / 60 / 1 | breakout | 1,25 % / 90 / 2 |
| XRP/USDT | trend-following | 1 % / 120 / 1 | momentum | 1,25 % / 30 / 2 |
| ADA/USDT | breakout | 1,5 % / 90 / 2 | mean-reversion | 1 % / 60 / 1 |
| DOGE/USDT | momentum | 1,25 % / 30 / 2 | breakout | 1,5 % / 90 / 1 |
| AVAX/USDT | mean-reversion | 1 % / 60 / 1 | trend-following | 1,5 % / 120 / 2 |

Bornes garanties : risque ≤ 2 % par trade, lookback > 0, trades parallèles
entre 1 et 3 (plafond global de la machine).

## Sélection des actifs (1 à 8)

Le **Selector** classe les actifs par momentum ; `selectAssetsByMomentum`
borne le nombre retenu entre 1 et 8 (top du classement). Déterministe :
mêmes entrées → mêmes sorties.

## Trades en parallèle (max 3)

`canLaunchParallelTrade(active, max = 3)` : le plafond global est de
**3 ordres maximum** simultanés. Entrée négative → refus (fail-closed).

## Accès

- **God Mode** : configuration complète (`/dashboard/strategies`).
- **Pro** : visualisation des stratégies et KPI, à titre de conseil
  (le go/no-go reste une décision de l'utilisateur).
- Autres rôles : refus.

## Garde-fous

Aucune exécution, aucun ordre, aucun réseau. Toute modification des
constantes nécessite un nouveau tag et un réalignement `package.json`
(gouvernance de version, Sprint 17).
