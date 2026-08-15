# Sprint 12 — Paper Trading et Pipeline Simulé

**Projet :** SwiftHelper Clean
**Version cible :** `v0.7.0`
**Branche :** `main`
**Statut :** Préparation documentaire uniquement — **aucune implémentation**

**Contexte :**
- Sprint 11 `v0.6.0` clôturé et synchronisé sur `origin/main` ;
- branche `main`, `ahead = 0`, `behind = 0` ;
- Sprint 12 non commencé côté code ;
- quatrième prototype depuis Lovable ;
- le live trading reste **interdit** ;
- aucun ordre réel ne doit être possible ;
- scheduler, workers, notifications et exports restent **désactivés par défaut** ;
- le machine learner reste **désactivé** ;
- le kill-switch reste **actif par défaut** ;
- `executionAllowed` reste **false**.

> **Ce document est une préparation, pas une activation.** Aucun moteur paper, aucun
> ordre, aucun broker, aucun appel réseau, aucun scheduler, worker, notification,
> export nightly ou ML n'est créé dans ce jalon.

---

## 1. Paper trading

Le paper trading simule des décisions et des positions sur un **capital virtuel isolé**,
sans jamais toucher un portefeuille réel.

### Distinction des trois niveaux

| Niveau | Définition | Source S09/S10 |
| --- | --- | --- |
| **Signal** | Observation brute issue des indicateurs et du régime | `src/sentinel/` (régime, opportunité) |
| **Plan paper** | Décision structurée (score, direction, plan d'entrée SL/TP) | `src/selector/` (`PaperDecision`, `EntryPlan`) |
| **Position simulée** | État ouvert/fermé sur un capital virtuel, avec mark-to-market et PnL | Sprint 12 (à venir, non implémenté ici) |

### Règles

- **Capital virtuel isolé** : aucune fusion avec un solde réel, aucun compte réel.
- **Solde initial configurable mais non validé** : paramètre injecté `null`/pending ;
  aucune valeur par défaut n'est inventée.
- **Absence totale d'impact sur un portefeuille réel** : tout reste en mémoire ou en
  fixture locale.
- **Aucune clé exchange** : aucun secret, aucune clé API, aucun identifiant de compte.
- **Aucun ordre réel** : aucune demande d'exécution n'est émise.
- **Aucun appel broker** : aucun appel réseau, aucun client broker.
- **`executionAllowed: false`** : littéral, sur toute sortie.

---

## 2. Pipeline simulé

Flux complet décrit (chaque étape est **pure et déterministe** ; aucune n'exécute un
ordre ni ne sort du process) :

```
market snapshot (OHLCV, read-only)
  → indicateurs (EMA/ATR/ADX/volume, src/selector/indicators)
  → régime de marché (src/sentinel/regime-detector)
  → opportunité (src/sentinel/opportunity-classifier)
  → scoring (src/selector/scoring)
  → Risk Engine (src/risk/engine → RiskDecision, veto, sizing, coûts)
  → décision paper (paper-ok | no-trade, executionAllowed: false)
  → position simulée (ouverture virtuelle)
  → mark-to-market (bougie par bougie)
  → SL/TP simulés (sortie virtuelle)
  → sortie simulée (raison explicite)
  → journalisation (intention uniquement, sans donnée sensible)
```

Le pipeline est **aval** des modules existants : il consomme `PaperDecision` et
`RiskDecision` sans modifier `src/sentinel/`, `src/selector/` ni `src/risk/`.

---

## 3. États paper

| État | Signification |
| --- | --- |
| `candidate` | Opportunité détectée, pas encore évaluée par le Risk Engine |
| `paper-planned` | Plan paper validé (paper-ok), pas encore ouvert |
| `paper-open` | Position simulée ouverte (mark-to-market actif) |
| `paper-partially-closed` | Sortie partielle simulée réalisée |
| `paper-closed` | Position fermée (SL/TP/invalidation/régime) |
| `rejected` | Plan refusé par le Risk Engine ou par validation |
| `cancelled` | Plan annulé avant ouverture (ex. cooldown, doublon) |
| `blocked` | Bloqué par kill-switch, emergency brake ou garde-fou |
| `expired` | Opportunité périmée (fenêtre dépassée, sans ouverture) |

Transitions indicatives (à valider, aucune machine à états codée ici) :

```
candidate → paper-planned | rejected | blocked | expired
paper-planned → paper-open | cancelled
paper-open → paper-partially-closed → paper-closed
paper-open → paper-closed
```

---

## 4. Position simulée

Contrat de données proposé (types purs, non implémentés ici) :

```ts
type PaperPosition = {
  id: string                    // identifiant déterministe (voir section 9)
  symbol: string
  direction: 'long' | 'short'
  strategy: string              // PairStrategy (S09)
  entryPrice: number
  quantity: number              // quantité VIRTUELLE
  stopLoss: number              // SL obligatoire (S09 slAtrMult = 1.5)
  takeProfit: number            // TP cohérent (S09)
  leverage: number | null       // levier théorique — pending si non validé
  riskPlan: { riskPct: number | null; riskAmount: number | null }  // pending si absent
  openedAt: string
  closedAt: string | null
  exitReason: string | null
  fees: { entry: number | null; exit: number | null }   // théoriques, pending si absent
  slippage: { entry: number | null; exit: number | null } // théoriques
  grossPnl: number | null
  netPnl: number | null
  drawdownPct: number | null    // drawdown associé pendant la position
}
```

Toute valeur inconnue reste **nullable/pending** ; elle ne peut pas être inventée et
doit empêcher une ouverture ou un calcul.

---

## 5. Exécution simulée

### Règles

- **Aucune exécution réelle** : le remplissage est un calcul local explicite.
- **Remplissage simulé explicite** : le prix de remplissage est dérivé du prix de la
  bougie (ex. ouverture/fermeture), jamais d'un flux externe.
- **Règles d'écart prix demandé / prix simulé** : l'écart est modélisé par le slippage
  théorique **si et seulement si** le taux est validé ; sinon la valeur est pending et
  l'ouverture est bloquée (fail-closed).
- **Gestion des bougies** : une position est markée à la clôture de chaque bougie
  fournie, sans saut de temps.
- **Priorité SL/TP sur une même bougie** : si une bougie touche à la fois SL et TP, le
  SL est prioritaire (sortie conservatrice) — règle à valider, documentée comme
  comportement fail-closed.
- **Absence de look-ahead** : aucune donnée postérieure à la bougie courante n'est
  utilisée.
- **Idempotence** : ré-évaluer un même identifiant de position/événement ne produit pas
  de double ouverture ni de double sortie.
- **Rejet d'un plan incomplet** : plan sans SL valide, sans TP cohérent ou sans sizing
  → `rejected`/`blocked`.
- **Respect du Risk Engine** : un `RiskDecision` `no-trade` empêche toute ouverture.
- **Respect du kill-switch** : `killSwitchActive === true` → `blocked`, aucune position.

---

## 6. Gestion du capital virtuel

- **Capital virtuel isolé** : jamais confondu avec un solde réel.
- **Réservation de marge théorique** : calculée à partir du levier **si validé** ;
  sinon pending.
- **Exposition** : agrégation théorique des positions ouvertes.
- **PnL réalisé** : somme des sorties simulées (net de frais/slippage).
- **PnL latent** : mark-to-market des positions ouvertes.
- **Frais** : théoriques, `null` si taux non validé.
- **Slippage** : théorique, `null` si taux non validé.
- **Drawdown** : `currentDrawdownPct` (seuil confirmé S10 `0.10`) vs perte journalière
  (`maxDailyLossPct = 0.05` S09) — réutilisés, jamais modifiés.
- **Fail-closed si configuration pending** : toute valeur obligatoire absente →
  `no-trade` ou simulation bloquée (raison explicite).

**Aucune valeur non validée n'est fixée.** Les paramètres inconnus (solde initial,
levier par tier, frais, slippage) restent **nullable/pending** et interdisent
l'exécution tant qu'ils ne sont pas confirmés.

---

## 7. SL/TP et sorties

- **SL obligatoire** : construit avant ouverture (contrat S09 `buildEntryPlan`,
  `hasValidStopLoss`, `slAtrMult = 1.5`).
- **TP cohérent** : direction long → TP > entrée ; direction short → TP < entrée
  (sinon `tp-incoherent`, S10).
- **Sortie simulée sur SL** : clôture virtuelle, raison `stop-loss`.
- **Sortie simulée sur TP** : clôture virtuelle, raison `take-profit`.
- **Sortie sur invalidation du signal** : réutilise `exit-invalidation` (S09).
- **Sortie sur changement de régime** : réutilise le régime `src/sentinel/`.
- **Sortie partielle** : `partialTakeFraction` S09 reste un **exemple non validé** ;
  théorique tant qu'il n'est pas confirmé.
- **Break-even et trailing** : **théoriques** si non validés (exemples S09
  `breakEvenTriggerR` / `trailAtrMult` non transformés en constantes).
- **Cooldown après sortie** : `cooldownCandles = 3` (S09) réutilisé.
- **Interdiction de martingale** : la taille ne peut jamais augmenter après une perte
  (contrat S09 `nextEntrySize`).

---

## 8. Journalisation

Événements proposés (intention uniquement, aucune émission, aucune donnée sensible) :

| Événement | Signification |
| --- | --- |
| `paper-plan-created` | Plan paper validé créé |
| `paper-plan-rejected` | Plan refusé par validation ou Risk Engine |
| `paper-position-opened` | Position simulée ouverte |
| `paper-position-updated` | Mark-to-market / état mis à jour |
| `paper-position-closed` | Position fermée |
| `paper-stop-triggered` | SL simulé atteint |
| `paper-take-profit-triggered` | TP simulé atteint |
| `paper-risk-blocked` | Blocage par garde-fou Risk Engine |
| `paper-kill-switch-blocked` | Blocage par kill-switch |

**Aucune donnée sensible** (secret, clé, email, identifiant brut) ne doit être
journalisée — réutiliser la règle de détection du Sprint 11
(`src/notifications/validation.ts`).

---

## 9. Replay et déterminisme

- **Replay OHLCV isolé** : une exécution de replay consomme une série de bougies
  figée, sans accès à une source externe.
- **Résultat reproductible** : mêmes entrées → mêmes sorties (pureté).
- **Identifiants déterministes** : `id` dérivé de `symbol + direction + strategy +
  openedAt` (hash stable), sans aléa ni horloge.
- **Absence de données futures** : l'index de bougie courante borne toute lecture.
- **Horodatage contrôlé** : les timestamps proviennent de la série fournie, jamais de
  l'horloge système.
- **Absence de réseau** : aucun fetch/socket/worker.
- **Séparation fixture / production** : les fixtures de replay (`src/data/`) sont
  distinctes de tout chemin d'exécution réel ; aucun mélange.

---

## 10. Tests prévus

Décrits ici, **non encore écrits**. `tests/sprint-12-paper.test.ts` (futur) couvrira au
minimum :

1. création d'un plan paper valide ;
2. plan refusé par le Risk Engine (veto → `rejected`/`blocked`) ;
3. SL obligatoire (`no-stop-loss`) ;
4. TP incohérent (`tp-incoherent`) ;
5. ouverture virtuelle (`paper-open`) ;
6. mark-to-market déterministe ;
7. SL simulé (sortie `stop-loss`) ;
8. TP simulé (sortie `take-profit`) ;
9. sortie sur invalidation du signal ;
10. sortie sur changement de régime ;
11. frais théoriques ;
12. slippage théorique ;
13. drawdown (seuil 0.10) ;
14. perte journalière (seuil 0.05) ;
15. cooldown après sortie ;
16. idempotence (pas de double ouverture/sortie) ;
17. replay identique (déterminisme) ;
18. absence de look-ahead ;
19. kill-switch actif → bloqué ;
20. `executionAllowed === false` partout ;
21. absence d'ordre réel ;
22. absence de réseau.

---

## 11. Garde-fous

Confirmés **inchangés** dans ce jalon :

| Garde-fou | État |
| --- | --- |
| kill-switch actif | ✅ `DEFAULT_CONFIG.killSwitchActive = true` |
| `executionAllowed` | ✅ littéral `false` partout |
| broker absent | ✅ aucun client, aucun appel réseau |
| live bloqué | ✅ interdit |
| scheduler inactif | ✅ `IRC_SCHEDULER_ENABLED = false` (S11) |
| worker inactif | ✅ aucun démarrage automatique (S11) |
| notifications inactives | ✅ `IRC_NOTIFICATIONS_ENABLED = false` (S11) |
| exports nightly inactifs | ✅ `ML_EXPORT_NIGHTLY_ENABLED = false` (S11) |
| ML inactif | ✅ observation only, aucun learner exécuté |
| RBAC inchangé | ✅ `src/domain/`, `src/lib/access-control.ts` |
| ControlledDemo inchangé | ✅ `src/domain/demo-controls.ts` |
| `isolate/` | ✅ non suivi, inchangé, exclu |

Ne sont modifiés dans ce jalon : **aucun fichier applicatif**. Seul
`docs/sprints/sprint-12-paper-trading.md` est créé.

---

## 12. Hors périmètre

Sont **explicitement exclus** du Sprint 12 :

- trading réel ;
- connexion broker ;
- clés API ;
- ordres réels ;
- scheduler automatique ;
- worker automatique ;
- notifications actives ;
- exports nightly ;
- ML autonome ;
- optimisation de paramètres ;
- calibration de stratégie ;
- passage live.

---

## Conclusion

Le Sprint 12 est une **préparation documentaire**, pas une activation. Le paper trading
sera un moteur **pur, déterministe, local et fail-closed**, strictement aval des modules
S09/S10/S11 existants, sans broker, sans ordre réel, sans réseau et sans ML actif.
Toute valeur non confirmée reste `pending`/`null` et bloque la simulation.
