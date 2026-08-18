# Modes de fonctionnement du moteur — v1.0.0 (Phase 1 ter)

Contrat pur (`src/lib/modes.ts`) : trois modes, transitions bornées, aucune
exécution réelle. `executionAllowed` reste littéralement `false` dans tous
les états produits en v1.0.0.

## Les trois modes

| Mode | Comportement | Exécution |
|---|---|---|
| `inactive` | Moteur arrêté : aucune sélection, aucun ordre. | non |
| `advice` (défaut) | Conseils (métriques, paires) ; l'utilisateur décide. | non (`executionAllowed: false`) |
| `full_control` | Simulation de session de test : le moteur « passerait » ses ordres. | non (simulation locale, aucun ordre réel) |

## Transitions

- `inactive` ↔ `advice` : `setEngineMode`, réservé à Admin et au-dessus
  (`canSwitchMode`).
- → `full_control` : uniquement par `startFullControl`, **réservé à God
  Mode** (`canStartFullControl`) — sessions de test.
- → `advice` depuis `full_control` : `stopFullControl` (God Mode).
- Le passage direct par `setEngineMode` vers `full_control` est **refusé**
  (le mode passe obligatoirement par le contrat de lancement).

## Invariants

Dans tout état produit :

- `executionAllowed: false` ;
- `killSwitchActive: true` (kill-switch souverain) ;
- `riskVetoSovereign: true` (Risk Engine et veto souverains).

## Accès

- **God Mode** : sélection du mode, lancement/arrêt du full-control.
- **Super-Admin / Admin** : bascule `inactive`/`advice` ; pas de full-control.
- **Pro** : visualisation du mode actuel (par défaut : conseil).
- Autres rôles : refus.

## Garde-fous

Aucun ordre réel, aucun broker, aucun réseau, aucun live. Le full-control
reste une simulation locale ; une exécution réelle exigerait un
environnement live explicitement autorisé (décision humaine distincte,
hors périmètre v1.0.0).
