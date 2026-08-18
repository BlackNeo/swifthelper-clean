# Rôles utilisateurs — v1.0.0 (Phase 1 bis)

## Hiérarchie

| Rang | Rôle | Accès |
|---|---|---|
| 6 | `god_mode` | stratégie complète, métriques exactes, configuration, calibrage |
| 5 | `super_admin` | administration des utilisateurs/rôles, reset de PIN (technique) |
| 4 | `admin` | paramétrages et go/no-go, métriques partielles |
| 3 | `pro` | sélection de paires (8), go/no-go conseil, cooldown/freeze |
| 2 | `trader` | métriques limitées, pas de go/no-go |
| 1 | `viewer` | performance globale uniquement, masquée |

## Interdictions strictes

- **Aucun ordre sur les comptes clients** : tous les rôles, sans exception
  (`canExecuteClientOrders` renvoie toujours `false`).
- **Super-Admin** : pas d'accès à la stratégie complète.
- **God Mode** : pas d'ordres sur les comptes clients.

## Capacités

- `canSeeFullStrategy` : God Mode seul.
- `canManageUsers` : Super-Admin et God Mode.
- `canSelectPairs` / `canGiveGoNoGoAdvice` : Pro et au-dessus.
- `canExecuteClientOrders` : toujours `false`.

## Fonctionnement de la machine

- 8 paires sélectionnées (`src/lib/machine.ts`).
- 3 ordres maximum.
- Arrêt d'urgence : termine les positions et met à disposition un rapport
  (`/reports/emergency`) — contrat désactivé en v1.0.0.

## Calibrage (God Mode)

Suggestions statiques dans `src/lib/calibration.ts` : risque max, drawdown max,
perte journalière, paires (8), ordres max (3).
