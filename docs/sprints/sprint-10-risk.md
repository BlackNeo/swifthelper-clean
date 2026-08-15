# Sprint 10 — Risk Engine, Veto, Kill-Switch et Guardrails

**Projet :** SwiftHelper Clean
**Version cible :** `v0.5.0`
**Branche :** `main`
**Statut :** Implémenté (déterministe, local, paper-ready) — drawdown résolu à 10 % ; registre de configuration typé ajouté (niveau 1 confirmé / niveau 2 pending, `src/risk/config-types.ts` + `src/risk/config-registry.ts`) ; valeurs pending injectées (null → no-trade) ; aucun commit/tag/push effectué.

## Objectif

Construire, **au-dessus** du socle déterministe Swift Sentinel (`src/sentinel/`) et du
moteur de sélection paper-only (`src/selector/`), un **Risk Engine** souverain qui :

1. reçoit une décision paper déjà produite par le sélecteur (`PaperDecision`) ;
2. reçoit un état de compte paper (équité, historique de drawdown, pertes) ;
3. produit une décision de risque explicable (`RiskDecision`) qui ne peut **jamais**
   autoriser une exécution réelle.

Le Risk Engine reste **déterministe, local, paper-ready**, sans broker, sans ordre,
sans scheduler, sans worker, sans notification, sans ML actif, sans trading réel.

Toute sortie porte le littéral `executionAllowed: false`.

## Statut du document

Ce document est la **spécification de référence** du Risk Engine. L'implémentation
(`src/risk/`, `tests/risk.test.ts`, `tests/risk-config.test.ts`) est réalisée en mode
déterministe, local, paper-ready. Les valeurs non documentées au Sprint 09 restent
explicitement **« à valider »** : aucune nouvelle constante métier n'est inventée.

---

## 1. Architecture des fichiers proposés

Les fichiers suivants sont **proposés** pour l'implémentation du Sprint 10 (à confirmer
avant écriture) :

| Fichier | Responsabilité |
| --- | --- |
| `src/risk/types.ts` | Types et contrats du Risk Engine (décision, veto, sizing, frais, états) |
| `src/risk/constants.ts` | Constantes : réutilisation des valeurs S09 documentées ; nouveaux paramètres marqués « à valider » |
| `src/risk/sizing.ts` | Position sizing, risque par trade, levier par tier (pur, déterministe) |
| `src/risk/drawdown.ts` | Drawdown 24 h et perte journalière (pur, déterministe) |
| `src/risk/costs.ts` | Frais et slippage théoriques (pur, déterministe) |
| `src/risk/veto.ts` | Conditions de veto (blocages catégoriques, non contournables) |
| `src/risk/emergency-brake.ts` | Emergency brake et kill-switch : états et transitions |
| `src/risk/guardrails.ts` | Assemblage des garde-fous et vérifications globales |
| `src/risk/engine.ts` | Point d'entrée `evaluateRisk` |
| `tests/risk.test.ts` | Tests unitaires déterministes du Sprint 10 |
| `src/risk/config-types.ts` | Types du registre de configuration (niveau 1 confirmé / niveau 2 pending) |
| `src/risk/config-registry.ts` | Registre typé des paramètres + garde de décision (no-trade si obligatoire pending) |
| `tests/risk-config.test.ts` | Tests du registre de configuration |

Aucun fichier existant de `src/sentinel/` ou de `src/selector/` n'est modifié.

## 2. Pipeline

```
PaperDecision (src/selector)
  + état de compte paper (équité, historique)
    → calcul du drawdown 24 h / perte journalière
    → position sizing + risque par trade + levier par tier
    → estimation frais + slippage (théorique)
    → vérification SL obligatoire / TP / break-even / trailing / cooldown
    → évaluation des veto
    → emergency brake + kill-switch
    → RiskDecision (paper-ok | no-trade)
```

Le Risk Engine est **aval** du sélecteur : il consomme `PaperDecision` sans jamais
modifier `runEngine`, `evaluateRiskGate` ni `buildEntryPlan`.

## 3. Types et contrats attendus

Les types ci-dessous sont le **contrat implémenté** dans `src/risk/types.ts`.
`executionAllowed` reste le littéral `false`, exactement comme dans le socle S09.

```ts
// Réutilisé depuis src/selector/types.ts (non modifié)
import type {
  EntryPlan,
  PaperDecision,
  PaperDirection,
  PairStrategy,
} from '../selector/types'
import type { MarketRegime } from '../sentinel/types'

export const riskVerdicts = ['paper-ok', 'no-trade'] as const
export type RiskVerdict = (typeof riskVerdicts)[number]

export const killSwitchStates = ['active', 'released'] as const
export type KillSwitchState = (typeof killSwitchStates)[number]

export const emergencyBrakeStates = ['released', 'armed', 'tripped'] as const
export type EmergencyBrakeState = (typeof emergencyBrakeStates)[number]

export const vetoCodes = [
  'kill-switch-active',
  'emergency-brake-tripped',
  'daily-loss-limit',
  'drawdown-limit',
  'no-stop-loss',
  'invalid-entry-plan',
  'sizing-not-computable',
  'leverage-tier-undefined',
  'cooldown-active',
] as const
export type VetoCode = (typeof vetoCodes)[number]

// État de compte paper (entrée du Risk Engine).
export type RiskAccountState = {
  equity: number
  equityHistory: readonly number[]   // pour le drawdown 24 h
  realizedDailyLossPct: number       // perte journalière déjà réalisée
}

// Position sizing : valeurs à valider (aucune valeur retenue au Sprint 09).
export type LeverageTier = {
  tier: number
  maxLeverage: number
}

export type SizingProposal = {
  size: number
  riskPct: number          // risque par trade, fraction de l'équité
  riskAmount: number       // montant absolu risqué
  leverage: number
  tier: number | null
}

// Frais et slippage : estimation théorique, jamais un coût d'exécution réel.
export type CostEstimate = {
  feeCost: number
  slippageCost: number
  totalCost: number
}

export type GuardrailCheck = {
  id: string
  label: string
  passed: boolean
  reason: string
}

export type RiskDecision = {
  symbol: string
  direction: PaperDirection
  strategy: PairStrategy
  regime: MarketRegime
  score: number
  sizing: SizingProposal | null
  costs: CostEstimate | null
  entryPlan: EntryPlan | null
  vetoes: readonly VetoCode[]
  vetoReasons: readonly string[]
  guardrails: readonly GuardrailCheck[]
  killSwitch: KillSwitchState
  emergencyBrake: EmergencyBrakeState
  verdict: RiskVerdict
  executionAllowed: false     // littéral, toujours false
}
```

### Contrats fonctionnels

- `evaluateRisk(decision, accountState, config) → RiskDecision` : fonction **pure**.
- `computeSizing(entryPlan, accountState, config) → SizingProposal | null` : pur,
  déterministe, interdit le martingale (réutilise le contrat `nextEntrySize`).
- `computeDrawdown(equityHistory) → { currentDrawdownPct, dailyLossPct }` : pur.
- `computeCosts(entryPlan, config) → CostEstimate | null` : pur, théorique.
- `evaluateVetoes(...) → readonly VetoCode[]` : pur, aucune condition contournable.
- `emergencyBrakeTransition(state, trigger) → EmergencyBrakeState` : pur, `tripped`
  est **collant** et requiert une réinitialisation explicite (paper-only).
- `killSwitch` : **actif par défaut** (identique à `DEFAULT_CONFIG.killSwitchActive = true`) ;
  il ne peut être relâché qu'explicitement, toujours en paper-only.

## 4. Constantes

### Réutilisées du Sprint 09 (documentées, sans modification)

Toutes les valeurs ci-dessous proviennent des constantes S09 déjà engagées. Le Risk
Engine les **réutilise** telles quelles :

| Constante | Source S09 | Valeur |
| --- | --- | ---: |
| `maxDrawdownPct` (limite de drawdown) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 0.10 (10 %) |
| `maxDailyLossPct` (perte journalière) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 0.05 (5 %) |
| `slAtrMult` (SL obligatoire) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 1.5 ATR |
| `tpAtrMult` (TP ATR-based) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 2.5 ATR |
| `tpRiskReward` (TP fixed-rr) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 2 |
| `breakEvenTriggerR` (break-even) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 1 R |
| `trailAtrMult` (trailing) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 1.5 ATR |
| `partialTakeFraction` (sortie partielle) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 0.5 |
| `cooldownCandles` (cooldown) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 3 |
| `minScore` (seuil tradable) | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 40 |
| `maxActive` / `hardMaxActive` | `src/selector/constants.ts` (`DEFAULT_CONFIG`) | 6 / 8 |
| `FEE_COVERAGE_MIN` / `FEE_COVERAGE_TARGET` | `src/selector/constants.ts` | 2.0 / 4.0 |
| `MIN_LIQUIDITY` | `src/selector/constants.ts` | 0.3 |
| `MIN_ATR_PCT` | `src/selector/constants.ts` | 0.003 |
| `ADX_STRONG` | `src/selector/constants.ts` | 25 |
| `EXCESSIVE_VOLATILITY_RATIO` | `src/sentinel/constants.ts` | 0.08 |

Parmi ces constantes S09, **break-even (`breakEvenTriggerR`)**, **trailing**
(`trailAtrMult`) et **sortie partielle (`partialTakeFraction`)** sont des **exemples**
présents dans le code S09 mais **non validés pour le Risk Engine** : ils relèvent du
niveau 2 (pending) du registre de configuration et ne sont **pas** réutilisés comme
constantes validées (voir la matrice et le registre ci-dessous).

### Nouvelles grandeurs — « à valider » (aucune valeur inventée)

Les grandeurs suivantes sont requises par le périmètre Sprint 10 mais **ne disposent
d'aucune valeur documentée au Sprint 09**. Elles restent **« à valider »** et ne
recevront une valeur qu'après confirmation explicite du Product Conceptor :

| Grandeur | Statut |
| --- | --- |
| risque par trade (plafond de `riskPct`) | à valider |
| position sizing (formule de `size` à partir du risque) | à valider |
| levier par tier (nombre de tiers et `maxLeverage` de chaque tier) | à valider |
| slippage (modèle et valeur théorique) | à valider |
| fenêtre de temps du drawdown 24 h (bornes exactes) | à valider |
| seuil de déclenchement de l'emergency brake | à valider |

**Règle** : aucune de ces valeurs ne doit être codée comme constante sans une
confirmation explicite. En l'absence de valeur validée, la fonction concernée retourne
un état « à valider » explicite et le Risk Engine refuse toute décision (no-trade).

### Typage des valeurs non décidées

Les valeurs non décidées ne seront **jamais** codées en dur dans `src/risk/constants.ts`.
Elles seront représentées de l'une des deux façons suivantes :

1. **paramètre injecté** : un champ d'un `RiskConfig` passé à `evaluateRisk`, sans
   valeur par défaut décidée (`null`) tant qu'elle n'est pas validée ;
2. **placeholder typé** : une valeur `'a-valider'` explicite qui force le Risk Engine
   à produire `no-trade` avec la raison « valeur non validée » tant qu'aucune valeur
   n'est fournie.

Aucun de ces mécanismes ne modifie `executionAllowed` (toujours `false`).

### Catégories de seuils

Trois catégories sont distinguées. Une même grandeur ne peut pas appartenir à deux
catégories sans décision explicite.

| Catégorie | Définition | Effet paper |
| --- | --- | --- |
| **hard limit** | Seuil dur : au-delà, aucune nouvelle entrée n'est autorisée. | `no-trade` |
| **operational brake** | Frein opérationnel, éventuellement à état : réduit ou bloque l'activité ; réarmable sauf mention contraire. | `no-trade` / blocage d'entrée |
| **seuil d'alerte** | Seuil de surveillance : signale une dégradation sans bloquer par lui-même. | alerte uniquement |

### Divergence documentée — drawdown (résolue)

| Source | Valeur | Statut |
| --- | --- | --- |
| Risk gate S09 (`DEFAULT_CONFIG.maxDrawdownPct`) | drawdown opérationnel **10 %** | **retenu** — `DRAWDOWN_OPERATIONAL_BRAKE = 0.10` |
| Document métier cité (`MAX_DRAWDOWN_PCT`) | limite métier **-25 %** | source externe non confirmée (absente du dépôt) — **non codée, aucun effet exécutable** |

Décision validée : seule la valeur confirmée `DRAWDOWN_OPERATIONAL_BRAKE = 0.10` est
implémentée. `MAX_DRAWDOWN_PCT = -25` reste **documentaire** : valeur `-25 %`, statut
« source absente du dépôt », action « à confirmer ultérieurement », aucun effet exécutable.

### Matrice de décisions à valider

| Paramètre | Catégorie | Valeur S09 documentée | Statut Sprint 10 | Décision attendue |
| --- | --- | --- | --- | --- |
| risque par trade | hard limit (plafond) | aucune | à valider | plafond de `riskPct` à fixer |
| sizing | dérivé (risque + SL) | aucune | à valider | formule de `size` à fixer |
| levier par tier | hard limit | aucune | à valider | tiers + `maxLeverage` à fixer |
| drawdown | hard limit + operational brake | 10 % (risk gate) / -25 % (métier) | **résolu : 10 % retenu** | -25 % documentaire uniquement |
| perte journalière | hard limit | 5 % (`maxDailyLossPct`) | confirmé S09 | conserver ou revalider |
| frais (taux réel) | hard limit (couverture) | aucune (taux par paire non confirmé) | pending | taux à valider ; `FEE_COVERAGE_MIN`/`TARGET` (scoring sélecteur) restent confirmés S09 |
| slippage | seuil d'alerte (théorique) | aucune | à valider | modèle + valeur à fixer |
| fenêtre 24 h | paramètre temporel | aucune | à valider | bornes exactes à fixer |
| emergency brake | operational brake (collant) | aucune | à valider | seuil de déclenchement à fixer |
| SL | hard requirement (obligatoire) | 1.5 ATR (`slAtrMult`) | confirmé S09 | conserver ou revalider |
| TP | règle de sortie | 2.5 ATR / RR 2 | confirmé S09 | conserver ou revalider |
| break-even | règle de sortie (théorique) | exemple S09 1 R (`breakEvenTriggerR`) — non validé | pending | valeur à valider (exemple ≠ constante) |
| trailing | règle de sortie (théorique) | exemple S09 1.5 ATR (`trailAtrMult`) — non validé | pending | valeur à valider (exemple ≠ constante) |
| cooldown | operational brake | 3 bougies (`cooldownCandles`) | confirmé S09 | conserver ou revalider |
| invalidation de signal | règle de sortie | S09 `exit-invalidation` / changement de régime | confirmé S09 | conserver |

Les valeurs « confirmé S09 » sont **réutilisables telles quelles** ; leur éventuelle
revalidation reste une décision explicite, jamais un ajustement automatique.

### Registre de configuration — deux niveaux (`config-types.ts` / `config-registry.ts`)

Le Sprint 10 définit les paramètres à **deux niveaux seulement**, matérialisés par un
registre typé :

- **Niveau 1 — confirmé** : `DRAWDOWN_OPERATIONAL_BRAKE = 0.10` (Risk Gate S09),
  kill-switch actif par défaut, `executionAllowed: false`, et les valeurs/règles déjà
  prouvées par le code S09 (perte journalière 5 %, SL obligatoire, TP cohérent,
  cooldown 3 bougies, invalidation de signal).
- **Niveau 2 — pending** : risque par trade, levier par tier, slippage, frais (taux),
  seuil emergency brake, fenêtre exacte de calcul, break-even, trailing, et toute
  valeur absente ou ambiguë.

Chaque entrée du registre documente : `id`, `type`, `unit`, `status`, `source`,
`value`, `knownBounds` (bornes connues), `behaviorIfAbsent` (comportement si absent),
`riskEngineEffect` (effet sur le Risk Engine) et `required` (obligatoire ou non).

Pour le **niveau 2** :

- `value: null` et `status: "pending"` ;
- `source` et `reason` explicites ;
- **aucune valeur par défaut inventée** ;
- un paramètre **obligatoire** encore pending fait échouer la garde de configuration
  (`evaluateConfigGate`) et produit **no-trade** ;
- `executionAllowed` reste `false`.

Les exemples S09 (break-even `1 R`, trailing `1.5 ATR`) sont conservés **à titre
d'exemple dans la documentation uniquement** et ne sont **pas** transformés en
constantes validées.

`MAX_DRAWDOWN_PCT = -25` n'est **pas codé** : source absente du dépôt connecté,
conservé en documentation uniquement, aucun effet exécutable.

## 5. Règles déterministes par périmètre

### Position sizing et risque par trade

- le sizing est **déterministe** et **borné** par le risque par trade (à valider) ;
- la taille ne peut **jamais** augmenter après une perte (contrat `nextEntrySize` du
  Sprint 09, interdiction du martingale) ;
- un sizing non calculable (équité nulle/négative, risque non borné, ATR non fini)
  produit le veto `sizing-not-computable`.

### Drawdown 24 h et perte journalière

- `currentDrawdownPct >= maxDrawdownPct` → veto `drawdown-limit` (seuil **en divergence** : 10 % risk gate S09 vs -25 % métier — voir section 4, aucune valeur tranchée) ;
- `dailyLossPct >= maxDailyLossPct` → veto `daily-loss-limit` (5 % S09) ;
- la fenêtre « 24 h » est une **nouvelle** granularité temporelle à valider ; tant
  qu'elle n'est pas validée, le Risk Engine utilise l'historique fourni sans inventer
  de bornes.

### Levier par tier

- chaque entrée doit appartenir à **un et un seul tier** ;
- un tier indéterminé produit le veto `leverage-tier-undefined` ;
- le levier proposé ne peut pas dépasser `maxLeverage` du tier (à valider).

### Frais et slippage

- l'estimation des frais réutilise `feeRate` et la couverture des frais S09
  (`FEE_COVERAGE_MIN`/`FEE_COVERAGE_TARGET`) ;
- le slippage est **théorique** et sans valeur tant qu'il n'est pas validé ;
- aucun coût n'est imputé à un compte réel : tout reste paper.

### SL / TP / break-even / trailing / invalidation / cooldown

- SL **obligatoire** et construit **avant** toute entrée (contrat `buildEntryPlan`,
  `hasValidStopLoss`, `slAtrMult = 1.5`) ; SL absent ou invalide → veto `no-stop-loss` ;
- TP ATR-based (`2.5 ATR`) ou fixed-rr (`2`) selon `tpMode` ;
- break-even **théorique** — valeur pending (exemple S09 `1 R` non validé) ; aucune constante validée n'est embarquée ;
- trailing **théorique** — valeur pending (exemple S09 `1.5 ATR` non validé) ; aucune constante validée n'est embarquée ;
- invalidation de signal : réutilise `exit-invalidation` du Sprint 09 ;
- cooldown : réutilise `cooldownCandles = 3` ; un cooldown actif produit le veto
  `cooldown-active`.

### Veto

- un veto est **catégorique** : un seul veto suffit à produire `no-trade` ;
- aucun composant (y compris un futur `LearnerSignal`) ne peut contourner un veto ;
- la liste des veto est retournée avec une raison explicite pour chaque code.

### Emergency brake

- états : `released` → `armed` → `tripped` ;
- `tripped` est **collant** : seule une réinitialisation explicite (paper-only) permet
  de revenir à `released` ;
- `tripped` produit le veto `emergency-brake-tripped`.

### Kill-switch

- **actif par défaut** (inchangé, identique au S09) ;
- tant qu'il est actif, tout est `no-trade` avec le veto `kill-switch-active` ;
- son relâchement est explicite et reste paper-only.

## 6. Dépendances exactes

Le module `src/risk/` **importe** (lecture seule) :

### Depuis `src/sentinel/`

| Fichier | Élément consommé |
| --- | --- |
| `src/sentinel/types.ts` | `MarketRegime`, `DataQuality`, `RiskFlag` |
| `src/sentinel/constants.ts` | `EXCESSIVE_VOLATILITY_RATIO` (transitif via le régime) |

### Depuis `src/selector/`

| Fichier | Élément consommé |
| --- | --- |
| `src/selector/types.ts` | `PaperDecision`, `EntryPlan`, `PaperDirection`, `PairStrategy`, `EngineConfig`, `LearnerSignal`, `ScoreBreakdown`, `DecisionState` |
| `src/selector/constants.ts` | `DEFAULT_CONFIG` et les seuils documentés (drawdown, perte journalière, SL/TP, cooldown, etc.) |
| `src/selector/risk-gate.ts` | `buildEntryPlan`, `evaluateRiskGate`, `RiskGateInput`, `RiskGateResult` (consommés, **non modifiés**) |
| `src/selector/position.ts` | `Position`, `managePosition`, `nextEntrySize`, `applyCooldown`, `isInCooldown` |
| `src/selector/indicators.ts` | `IndicatorBundle` (ATR pour SL/TP/trailing) |

### Depuis `src/data/`

| Fichier | Élément consommé |
| --- | --- |
| `src/data/demo-universe.ts` | `UniverseItem` (fixtures de test uniquement) |

**Sens unique** : `src/risk/` dépend de `src/sentinel/` et `src/selector/`. Aucun de
ces modules n'est modifié, et aucun d'eux ne dépend de `src/risk/`.

## 7. Garde-fous inchangés

Le Sprint 10 ne modifie **aucun** des garde-fous existants :

- **kill-switch** : reste dans `DEFAULT_CONFIG` (`killSwitchActive: true` par défaut),
  dans `src/selector/` — non modifié ;
- **RBAC** : `src/domain/permissions.ts`, `src/domain/roles.ts`,
  `src/domain/sessions.ts`, `src/lib/access-control.ts` — non modifiés ;
- **ControlledDemo** : `src/domain/demo-controls.ts` — non modifié ;
- **`isolate/`** : non suivi et inchangé ;
- aucun flag d'automatisation activé, aucun `package.json` modifié, aucune config
  build/Convex modifiée.

## 8. Tests implémentés

`tests/risk.test.ts` (Risk Engine) et `tests/risk-config.test.ts` (registre de
configuration) couvrent au minimum :

1. kill-switch actif → `no-trade` + veto `kill-switch-active` (toujours) ;
2. emergency brake `tripped` → `no-trade` **collant** jusqu'à reset explicite ;
3. drawdown ≥ 10 % → veto `drawdown-limit` ;
4. perte journalière ≥ 5 % → veto `daily-loss-limit` ;
5. SL absent ou invalide → veto `no-stop-loss` ;
6. `entryPlan` null → veto `invalid-entry-plan` ;
7. cooldown actif → veto `cooldown-active` ;
8. sizing : risque par trade borné, taille jamais augmentée après perte (martingale) ;
9. levier : tier indéterminé → veto `leverage-tier-undefined` ; sinon ≤ `maxLeverage` du tier ;
10. frais et slippage : estimation déterministe, non négative, sans valeur inventée ;
11. veto non contournable par un `LearnerSignal` ;
12. `executionAllowed === false` partout (vérification permanente) ;
13. symétrie LONG/SHORT du sizing et des coûts ;
14. pureté/déterminisme : mêmes entrées → mêmes sorties ;
15. chaque `GuardrailCheck` possède un `id`, un `label` et une `reason`.

## 9. Vérifications

Séquence de vérification exécutée (résultats verts) :

- TypeScript : `bun tsc -b --noEmit`
- Lint du projet (script `lint` = typecheck ; ESLint non configuré)
- Tests : `bun test`
- Build : `bun run build`
- Vérification qu'aucun flag d'automatisation, RBAC, ControlledDemo, kill-switch ni
  `isolate/` n'a changé.

## 10. Décisions à valider

Toutes les décisions sont regroupées dans la **matrice de décisions à valider**
(section 4). Sont encore à valider avant toute autorisation d'exécution :

1. ~~trancher la divergence drawdown~~ — **résolue** : `DRAWDOWN_OPERATIONAL_BRAKE = 0.10` retenu ; `-25 %` conservé en documentation uniquement ;
2. fixer le risque par trade, le position sizing et le levier par tier ;
3. fixer le modèle et la valeur du slippage théorique ;
4. fixer les bornes exactes de la fenêtre « drawdown 24 h » ;
5. fixer le seuil de déclenchement de l'emergency brake ;
6. ~~confirmer que `src/selector/` reste strictement non modifié~~ — **vérifié** : Risk Engine strictement additif ;
7. ~~confirmer le typage des valeurs non décidées~~ — **résolu** : registre typé `src/risk/config-types.ts` (`value: null`, `status: "pending"`, `source`, `reason`).

Les valeurs des points 2 à 5 restent « à valider » : aucun défaut inventé, `no-trade`
tant qu'un paramètre obligatoire est pending.
