# Full-control — lancement depuis God Mode — v1.0.0 (Phase 1 ter)

Le **full-control** est le mode où le moteur « passerait lui-même ses
ordres ». En v1.0.0 il s'agit d'une **simulation locale de session de
test** : aucun ordre réel n'est passé, aucun broker n'est contacté, aucun
réseau n'est utilisé.

## Contrat

`src/lib/modes.ts` — `startFullControl(state, role)` /
`stopFullControl(state, role)`, équivalents fonctionnels purs des
endpoints prévus :

- `POST /engine/full-control/start` — **God Mode uniquement** ;
- `POST /engine/full-control/stop` — **God Mode uniquement**.

Résultats : `{ ok, state, error? }`. Rôle insuffisant → `{ ok: false,
error: 'forbidden' }`, état inchangé.

## Garde-fous appliqués même en full-control

- `executionAllowed: false` (jamais `true` en v1.0.0) ;
- `killSwitchActive: true` (kill-switch souverain) ;
- `riskVetoSovereign: true` (Risk Engine et veto souverains) ;
- aucun ordre, aucun broker, aucun réseau, aucun live ;
- lancement réservé à God Mode (sessions de test) ;
- arrêt : retour au mode `advice` (par défaut).

## Interface

God Mode → onglet « Modes » (`/dashboard/modes`) : boutons « Démarrer
full-control » et « Arrêter full-control », état du moteur affiché
(mode, `fullControlActive`, invariants).

## Limites

Une exécution réelle nécessiterait un environnement live explicitement
autorisé et un environnement de clés API privées — décision humaine
distincte, hors périmètre v1.0.0.
