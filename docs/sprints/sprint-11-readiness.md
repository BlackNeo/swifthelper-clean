# Sprint 11 — Readiness : Scheduler, Worker, Notifications et Exports

**Projet :** SwiftHelper Clean
**Version cible :** `v0.6.0`
**Branche :** `main`
**Statut :** Préparation documentaire uniquement — **aucune activation**

**Contexte :**
- Sprint 10 `v0.5.0` clôturé et synchronisé sur `origin/main` ;
- branche `main`, `ahead = 0`, `behind = 0` ;
- Sprint 11 non commencé côté code ;
- quatrième prototype depuis Lovable ;
- le live trading reste **interdit** ;
- aucun ordre réel ne doit être possible ;
- scheduler, workers, notifications et exports restent **désactivés par défaut**.

> **Ce document est une préparation, pas une activation.** Aucun scheduler, worker,
> notification, export, appel réseau, broker ou ordre n'est créé dans ce jalon.

---

## 1. Scheduler

### Contrat d'un cycle (théorique, non implémenté)

Un cycle du scheduler est une **fonction pure déclenchée par l'appelant**, jamais un
processus résident ni un `setInterval`/`cron` autonome :

```ts
// Contrat proposé — NON implémenté dans ce jalon.
type SchedulerCycle = {
  cycleId: string          // identifiant unique du cycle (idempotence)
  scheduledAt: string      // horodatage ISO de planification
  enabled: boolean         // doit être false par défaut
}

type SchedulerRun = {
  cycle: SchedulerCycle
  status: 'skipped' | 'scheduled'   // 'skipped' si enabled === false
  reason: string
}
```

### Règles

- **Idempotence** : un `cycleId` ne peut produire qu'un seul run effectif ; rejouer le
  même `cycleId` retourne le même résultat sans double exécution.
- **Fréquence théorique** : à valider (voir matrice, section 7). Aucune fréquence n'est
  codée ni lancée.
- **État `disabled` par défaut** : tout cycle est `enabled: false` par défaut.
- **Aucune exécution si le flag est `false`** : `IRC_SCHEDULER_ENABLED === false` → run
  `skipped`, raison « scheduler disabled ».
- **Aucun ordre réel** : un cycle ne peut que produire une intention paper, jamais un
  ordre.
- **Configuration invalide** : si un paramètre obligatoire est absent ou invalide, le
  cycle retourne `skipped` avec la raison « configuration invalide » (fail-closed).
- **Absence de scheduler actif dans ce jalon** : aucun composant ne démarre, ne planifie
  ni ne boucle. Aucun `setInterval`, `setTimeout` récurrent, `cron` ou worker de fond.

---

## 2. Worker

### Contrat d'exécution d'un job (théorique, non implémenté)

```ts
// Contrat proposé — NON implémenté dans ce jalon.
type WorkerJobState = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled'

type WorkerJob = {
  jobId: string
  kind: string             // type de job connu
  state: WorkerJobState
  payload: unknown         // validé avant exécution
  attempts: number
  enqueuedAt: string
  startedAt: string | null
  finishedAt: string | null
}
```

### Règles

- **États** : `queued` → `running` → (`completed` | `failed` | `cancelled`).
- **Prévention des doublons** : un `jobId` ne peut être exécuté qu'une fois ; un doublon
  déjà présent est ignoré (`cancelled`, raison « duplicate »).
- **Timeout théorique** : à valider (matrice, section 7). Aucun timeout n'est codé.
- **Retry théorique** : politique (nombre max, backoff) à valider ; aucun retry
  automatique n'est lancé dans ce jalon.
- **Absence d'exécution réelle** : le worker décrit des transitions d'état, il n'exécute
  aucun ordre, aucun appel réseau, aucun effet de bord.
- **Fail-closed si paramètres inconnus** : un `kind` inconnu ou un payload invalide
  produit `failed` (jamais une exécution partielle).

---

## 3. Notifications

### Événements admissibles (théoriques)

Uniquement des **intentions** liées aux garde-fous, jamais des opérations :

- `risk.veto` — un veto a été émis (ex. `kill-switch-active`, `drawdown-limit`) ;
- `risk.emergency-brake` — changement d'état de l'emergency brake (paper) ;
- `scheduler.skipped` — un cycle a été ignoré (flag false / config invalide) ;
- `worker.failed` — un job a échoué (fail-closed) ;
- `export.ready` — un export manuel contrôlé est prêt (sans données sensibles).

### Niveaux

| Niveau | Usage |
| --- | --- |
| `info` | événement neutre, intention enregistrée |
| `warning` | dégradation sans blocage (ex. job échoué, config invalide) |
| `critical` | garde-fou déclenché (kill-switch, emergency brake, veto) |

### Règles

- **Absence de données sensibles** : aucun secret, clé, mot de passe, token, email ou
  identifiant brut dans le contenu d'une notification.
- **Désactivée par défaut** : `IRC_NOTIFICATIONS_ENABLED === false` → aucune émission.
- **Journalisation de l'intention uniquement** : en mode désactivé, seule l'**intention**
  est enregistrée (structure typée, sans envoi réseau, sans email, sans canal externe).

---

## 4. Exports

### Règles

- **Export manuel éventuel** : un export ne peut être déclenché que **manuellement** et
  de façon explicite ; aucun export automatique dans ce jalon.
- **Export contrôlé et agrégé** : les données sont agrégées (compteurs, synthèses),
  jamais des enregistrements bruts sensibles.
- **Aucune donnée sensible** : aucun secret, clé, token, email ou identifiant brut.
- **Export nightly désactivé** : `ML_EXPORT_NIGHTLY_ENABLED === false` → aucun export
  nocturne ne se produit.
- **Validation du schéma avant génération** : toute génération est précédée d'une
  validation du schéma ; un schéma invalide → aucun fichier produit (fail-closed).

---

## 5. Flags

Documentés **sans les activer**. Aucun de ces flags n'est codé comme constante dans ce
jalon ; ils restent `false` par défaut et toute implémentation future doit être
fail-closed.

| Flag | Rôle (futur) | Défaut | Dans ce jalon |
| --- | --- | --- | --- |
| `IRC_SCHEDULER_ENABLED` | autorise la planification de cycles | `false` | non codé, non activé |
| `IRC_NOTIFICATIONS_ENABLED` | autorise l'émission de notifications | `false` | non codé, non activé |
| `ML_EXPORT_NIGHTLY_ENABLED` | autorise l'export nocturne | `false` | non codé, non activé |
| `IRC_EMERGENCY_BRAKE_ENABLED` | autorise l'armement automatique du brake | `false` | non codé, non activé |

**Règle globale** : `false` partout. Aucun flag ne peut passer à `true` sans confirmation
explicite, et aucun `true` ne peut autoriser un ordre réel ou un appel réseau.

---

## 6. Garde-fous

Confirmés **inchangés** dans ce jalon :

| Garde-fou | État |
| --- | --- |
| kill-switch actif par défaut | ✅ `DEFAULT_CONFIG.killSwitchActive = true` (`src/selector/constants.ts`) |
| `executionAllowed` | ✅ littéral `false` partout |
| aucun ordre | ✅ aucun code de placement d'ordre |
| aucun broker | ✅ aucun client broker, aucun appel réseau |
| aucun live | ✅ live trading interdit |
| aucun ML actif | ✅ observation only, aucun learner exécuté |
| aucune notification active | ✅ désactivée par défaut |
| aucun appel réseau | ✅ aucun fetch/websocket ajouté |
| RBAC | ✅ inchangé (`src/domain/permissions.ts`, `roles.ts`, `sessions.ts`, `src/lib/access-control.ts`) |
| ControlledDemo | ✅ inchangé (`src/domain/demo-controls.ts`) |
| `isolate/` | ✅ non suivi, inchangé, exclu |

Ne sont modifiés dans ce jalon : **aucun fichier applicatif**. Seul
`docs/sprints/sprint-11-readiness.md` est créé.

---

## 7. Matrice des valeurs

Toute valeur non confirmée est : **pending**, **nullable / placeholder typé**,
**interdite à l'exécution**, **documentée avec sa source manquante**.

| Paramètre | Type | Statut | Valeur | Source | Effet si absent |
| --- | --- | --- | --- | --- | --- |
| fréquence du cycle scheduler | `duration` | pending | `null` | source absente du dépôt | aucun cycle planifié |
| timeout d'un job worker | `duration` | pending | `null` | source absente du dépôt | job non exécuté (fail-closed) |
| retry (max / backoff) du worker | `retry-policy` | pending | `null` | source absente du dépôt | aucun retry |
| liste des événements de notification | `event-set` | pending | `null` | source absente du dépôt | aucune émission |
| canaux de notification | `channel-set` | pending | `null` | source absente du dépôt | aucun canal externe |
| schéma d'export | `schema` | pending | `null` | source absente du dépôt | aucun export généré |
| format / destination d'export | `format` | pending | `null` | source absente du dépôt | aucun export généré |
| horaire d'export nightly | `duration` | pending | `null` (flag `false`) | source absente du dépôt | export nocturne désactivé |
| seuil emergency brake | `fraction` | pending | `null` | déjà pending au S10 | arming auto désactivé |

**Règle** : aucun défaut inventé. Une valeur `null`/pending sur un paramètre obligatoire
→ aucune exécution (no-op / `skipped` / `failed`), jamais une exécution partielle.

---

## 8. Tests prévus

Décrits ici, **non encore écrits**. `tests/readiness.test.ts` (futur) couvrira au minimum :

1. **scheduler disabled** : `IRC_SCHEDULER_ENABLED === false` → run `skipped`, aucune
   planification ;
2. **worker non démarré** : aucun job ne passe à `running` sans activation explicite ;
3. **idempotence** : rejouer un même `cycleId` ne produit pas de double run ;
4. **absence de doublon** : un `jobId` déjà présent est ignoré (`cancelled`, « duplicate ») ;
5. **notification désactivée** : `IRC_NOTIFICATIONS_ENABLED === false` → aucune émission,
   intention journalisée uniquement ;
6. **export sans données sensibles** : le contenu ne contient ni secret, ni clé, ni email,
   ni identifiant brut ;
7. **export nightly désactivé** : `ML_EXPORT_NIGHTLY_ENABLED === false` → aucun export ;
8. **flags false** : les quatre flags restent `false` par défaut ;
9. **kill-switch** : actif par défaut (`killSwitchActive === true`) ;
10. **executionAllowed false** : toute sortie porte `executionAllowed === false` ;
11. **absence d'appel réseau** : aucun fetch/websocket/socket dans le périmètre.

---

## Conclusion

Le Sprint 11 est une **préparation documentaire**, pas une activation. Aucun scheduler,
worker, notification, export, broker, ordre, appel réseau ou ML actif n'est introduit.
Tous les flags restent `false`, le kill-switch reste actif par défaut et
`executionAllowed` reste littéralement `false`. Les paramètres non confirmés restent
`pending`/`null` et interdisent toute exécution.
