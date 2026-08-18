# Sessions de test grandeur nature (v1.0.0 — Phase 8)

## Objectif

Préparer les sessions de test « grandeur nature » : le moteur tourne en mode
**full-control simulé**, avec les **vraies données** des API publiques
documentées, mais **sans aucun ordre réel** (paper-trading uniquement).

Accès : `/dashboard/test-sessions`, réservé à **God Mode** (sessions de test
contrôlées).

## Périmètre v1.0.0

- Les sessions sont des **simulations** : `executionAllowed: false` dans tous
  les états.
- Les « vraies données » restent un **contrat désactivé** : Binance, CoinGecko
  et Alpha Vantage sont documentés (`src/lib/api-public.ts`) mais aucun appel
  réseau n'existe — statut `disabled`.
- Aucun réseau privé, aucun broker, aucun compte client : `privateNetwork:
  false`, `paperTradingOnly: true`.

## Prérequis

- Compte God Mode (`zsd`) connecté.
- Aucune clé API requise en v1.0.0 (les fournisseurs publics sont en contrat,
  les clés privées restent inutilisées).
- Aucune configuration d'environnement supplémentaire.

## Lancement d'une session

1. Ouvrir `/dashboard/test-sessions` (God Mode).
2. « Créer une session » — une session `TEST-###` est créée (état `created`).
3. « Démarrer » — état `running` (full-control simulé).
4. « Pause » / « Reprendre » — suspendre ou relancer la sélection.
5. « Arrêter » — état `stopped` (aucun ordre passé).

Chaque session expose :
- le mode (`full_control`) ;
- les sources de données (Binance · CoinGecko · Alpha Vantage, statut
  `disabled`) ;
- les garde-fous invariants (`executionAllowed: false`, `killSwitchActive:
  true`, `riskVetoSovereign: true`, `privateNetwork: false`) ;
- les métriques de surveillance (PnL, drawdown, win rate, trades).

## Surveillance des métriques

- PnL (résultat simulé, zéro en v1.0.0 — aucune donnée réelle).
- Drawdown (baisse maximale, contrat zéro).
- Win rate (part de trades gagnants, `null` tant qu'aucun trade).
- Trades comptés (plafond global : 3 en parallèle, `MACHINE_MAX_ORDERS`).

Aucune valeur affichée ne représente un solde ou un résultat réel.

## Arrêt d'urgence

- Bouton « Arrêt d'urgence » (God Mode, état terminal `emergency_stopped`).
- Le contrat prévoit : terminer les positions en cours et mettre à disposition
  un rapport `GET /reports/emergency`.
- En v1.0.0, ce contrat est **désactivé** (`emergencyStopContract`) : aucune
  position réelle n'existe, aucun rapport n'est généré.

## Limites

- Pas d'ordres réels : paper-trading uniquement, `executionAllowed: false`.
- Pas de réseau privé : aucune clé privée utilisée, aucun broker.
- Pas de lecture distante : les API publiques sont en contrat `disabled`.
- Les transitions sont fail-closed : toute action invalide est refusée
  (testée dans `tests/test-sessions.test.ts`).
- Le passage à une exécution réelle (données live, ordres) nécessitera une
  autorisation explicite — décision humaine, hors v1.0.0.

## Références

- `src/lib/test-sessions.ts`, `src/pages/TestSessionsPage.tsx`
- Composants : `TestSessionList`, `TestSessionDetail`, `TestSessionControls`
- Tests : `tests/test-sessions.test.ts`
