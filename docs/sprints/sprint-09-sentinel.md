# Sprint 09 — Swift Sentinel (fondation observe-only)

**Projet :** SwiftHelper Clean
**Version cible :** `v0.4.0` (fondation — le Sprint 09 reste en phase Définitions)
**Branche :** `main`
**Statut :** fondation interne `observe-only` ajoutée, sans exécution ni automatisation

## Objectif

Ajouter la fondation interne « Swift Sentinel » en mode **observe-only** : recevoir un
snapshot OHLCV ou un état de marché déjà disponible dans l'application et produire une
analyse structurée, **sans aucune possibilité d'exécution**.

Le résultat d'analyse porte toujours `executionAllowed: false`.

## Périmètre inclus

- types de snapshot OHLCV (`OhlcvCandle`, `MarketSnapshot`) ;
- types d'analyse (`MarketAnalysis`, `RegimeAssessment`, régimes, directions,
  opportunités, qualité des données, flags de risque) ;
- détecteur de régime déterministe (`detectRegime`) ;
- classifieur d'opportunité déterministe (`classifyOpportunity`) ;
- point d'entrée `analyzeMarket` ;
- tests unitaires ;
- cette documentation.

## Périmètre exclu

- aucune connexion broker ;
- aucun appel réseau supplémentaire ;
- aucun ordre ni exécution ;
- aucun scheduler ni worker ;
- aucun live ;
- aucun changement du kill-switch ;
- aucun changement du RBAC ;
- aucun flag d'automatisation activé ;
- aucun paramètre sensible exposé ;
- aucune dépendance à un LLM externe ;
- aucune logique propriétaire embarquée.

## Fichiers créés

- `src/sentinel/types.ts`
- `src/sentinel/constants.ts`
- `src/sentinel/regime-detector.ts`
- `src/sentinel/opportunity-classifier.ts`
- `src/sentinel/analyze.ts`
- `tests/sentinel.test.ts`

Aucun fichier applicatif existant n'est modifié.

## Entrée : snapshot

```ts
type OhlcvCandle = {
  timestamp: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

type MarketSnapshot = {
  id: string
  symbol: string
  source: 'demo' | 'fixture' | 'manual-test'
  capturedAt: string
  timeframe: string
  candles: readonly OhlcvCandle[]
}
```

## Sortie : analyse

```ts
type MarketAnalysis = {
  snapshotId: string
  symbol: string
  source: SnapshotSource
  regime: 'bull' | 'bear' | 'neutral' | 'transition' | 'unknown'
  direction: 'long' | 'short' | 'none'
  opportunity: 'watch' | 'candidate' | 'none'
  confidence: number            // 0..1
  dataQuality: 'valid' | 'incomplete' | 'invalid'
  reasons: readonly string[]
  riskFlags: readonly RiskFlag[]
  executionAllowed: false       // littéral, toujours false
}
```

`executionAllowed` est typé comme le littéral `false` : il est impossible, au niveau
du type, de produire un résultat autorisant une exécution.

## Règles de décision (transparentes et déterministes)

### Qualité des données

- bougies vides ou insuffisantes (`< 5`) → `incomplete`, flag `insufficient-data` ;
- valeur non finie, bougie incohérente (high/low/open/close), volume négatif,
  horodatage invalide → `invalid` ;
- horodatages non strictement croissants → flag `gap-in-series` ;
- volume nul ou négatif → flag `low-volume`.

Toute qualité différente de `valid` force `regime: unknown`, `direction: none`,
`opportunity: none` et `confidence: 0`.

### Régime et direction

- changement de signe du momentum entre la première et la seconde moitié →
  `transition`, direction `none` ;
- clôture au-dessus de la moyenne mais momentum non aligné → `neutral` +
  flag `contradictory-signal` ;
- clôture sous la moyenne mais momentum non aligné → `neutral` +
  flag `contradictory-signal` ;
- clôture au-dessus de la moyenne et momentum aligné → `bull`, direction `long` ;
- clôture sous la moyenne et momentum aligné → `bear`, direction `short` ;
- sinon → `neutral`, direction `none`.

### Opportunité

- qualité non valide, signal contradictoire ou volatilité excessive → `none` ;
- `transition` → `watch` ;
- `bull`/`bear` avec confiance suffisante → `candidate` ;
- `bull`/`bear` avec confiance insuffisante → `watch` ;
- `neutral`/`unknown` → `none`.

### Volatilité excessive

Si `amplitude moyenne (high - low) / prix moyen > 0.08`, le flag
`excessive-volatility` est posé et **aucune opportunité n'est ouverte**.

## Constantes de fondation

Toutes les constantes sont des défauts transparents, non propriétaires et marquées
« à valider » :

| Constante | Valeur | Rôle |
| --- | ---: | --- |
| `MIN_CANDLES` | 5 | bougies minimales |
| `TREND_BIAS` | 0.01 | écart clôture/moyenne pour une tendance |
| `SIGN_EPSILON` | 0.0005 | bande morte de signe |
| `RECENT_LOOKBACK` | 3 | bougies de momentum récent |
| `EXCESSIVE_VOLATILITY_RATIO` | 0.08 | seuil de volatilité excessive |
| `CANDIDATE_CONFIDENCE` | 0.6 | confiance minimale « candidate » |

Aucune de ces valeurs n'est un paramètre de trading réel et aucune n'est issue d'une
source externe copiée : elles constituent une fondation locale à valider lors de la
revue du Sprint 09.

## Tests

`tests/sentinel.test.ts` couvre :

1. scénario haussier ;
2. scénario baissier ;
3. scénario neutre ;
4. marché de transition ;
5. volatilité excessive ;
6. données insuffisantes ;
7. signal contradictoire ;
8. vérification permanente `executionAllowed === false`.

## Vérifications

- TypeScript : `bun tsc -b --noEmit`
- Lint du projet (script `lint` = typecheck ; ESLint non configuré)
- Tests : `bun test`
- Build : `bun run build`

Aucun flag d'automatisation, aucun garde-fou, aucun RBAC ni aucun kill-switch n'est
modifié : le module est strictement additif.
