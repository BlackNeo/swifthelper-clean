// Registre typé des paramètres du Risk Engine (déterministe, local, paper-ready).
//
// Il documente chaque paramètre et distingue strictement deux niveaux :
//   Niveau 1 — confirmé : valeurs/règles prouvées par le code S09 (non nullables).
//   Niveau 2 — pending  : value: null, source + reason ; aucun défaut inventé.
//
// Le registre est en lecture seule et ne modifie ni Sentinel, ni Selector, ni RBAC,
// ni ControlledDemo, ni kill-switch. executionAllowed reste false.

import type { RiskConfig } from './types'
import type {
  ConfirmedRiskParameter,
  PendingRiskParameter,
  RiskParameter,
} from './config-types'
import { isConfirmedParameter, isPendingParameter } from './config-types'

// NOTE — valeur exclue du registre :
// MAX_DRAWDOWN_PCT = -25 n'est PAS codé ici (source absente du dépôt connecté).
// Il est conservé uniquement dans la documentation, sans aucun effet exécutable.
// Voir docs/sprints/sprint-10-risk.md, section « Divergence documentée — drawdown ».

export const RISK_PARAMETER_REGISTRY: readonly RiskParameter[] = [
  // --- Niveau 1 : confirmé (prouvé par le code S09) ---
  {
    id: 'drawdown.operational-brake',
    type: 'number',
    unit: 'fraction',
    status: 'confirmed',
    value: 0.1,
    source:
      "Risk Gate S09 — src/selector/constants.ts DEFAULT_CONFIG.maxDrawdownPct = 0.1 ; src/risk/constants.ts DRAWDOWN_OPERATIONAL_BRAKE",
    knownBounds: { min: 0, max: 1 },
    behaviorIfAbsent: "Veto 'drawdown-missing' → no-trade.",
    riskEngineEffect:
      'Operational brake : blocage de toute nouvelle entrée dès 10 % de drawdown.',
    required: true,
  },
  {
    id: 'daily-loss.limit',
    type: 'number',
    unit: 'fraction',
    status: 'confirmed',
    value: 0.05,
    source: 'S09 — src/selector/constants.ts DEFAULT_CONFIG.maxDailyLossPct = 0.05',
    knownBounds: { min: 0, max: 1 },
    behaviorIfAbsent: "Veto 'daily-loss-not-validated' → no-trade.",
    riskEngineEffect: "Blocage des entrées dès que la perte journalière atteint 5 %.",
    required: true,
  },
  {
    id: 'kill-switch.default-active',
    type: 'boolean',
    unit: 'boolean',
    status: 'confirmed',
    value: true,
    source: 'S09 — src/selector/constants.ts DEFAULT_CONFIG.killSwitchActive = true',
    knownBounds: null,
    behaviorIfAbsent: 'Toujours présent ; actif par défaut.',
    riskEngineEffect:
      "Kill-switch actif par défaut → veto 'kill-switch-active' → no-trade tant qu'il n'est pas explicitement relâché (paper-only).",
    required: true,
  },
  {
    id: 'execution-allowed',
    type: 'literal boolean',
    unit: 'literal',
    status: 'confirmed',
    value: false,
    source:
      'S09 — MarketAnalysis / PaperDecision / RiskDecision : executionAllowed: false littéral.',
    knownBounds: null,
    behaviorIfAbsent: 'Invariant : ne peut jamais être absent.',
    riskEngineEffect: 'Toute sortie porte executionAllowed === false ; aucune exécution possible.',
    required: true,
  },
  {
    id: 'stop-loss.required',
    type: 'rule (boolean)',
    unit: 'boolean',
    status: 'confirmed',
    value: true,
    source:
      'S09 — EntryPlan.hasValidStopLoss (SL obligatoire avant toute entrée) ; slAtrMult = 1.5.',
    knownBounds: null,
    behaviorIfAbsent: "Veto 'no-stop-loss' → no-trade.",
    riskEngineEffect: 'Aucune entrée sans stop-loss valide.',
    required: true,
  },
  {
    id: 'take-profit.coherent',
    type: 'rule (boolean)',
    unit: 'boolean',
    status: 'confirmed',
    value: true,
    source:
      "S09 — EntryPlan.takeProfit ; tpMode 'atr' (tpAtrMult 2.5) / tpRiskReward 2.",
    knownBounds: null,
    behaviorIfAbsent: "Veto 'tp-incoherent' → no-trade.",
    riskEngineEffect: 'Take-profit incohérent avec la direction → no-trade.',
    required: true,
  },
  {
    id: 'cooldown.after-exit',
    type: 'number',
    unit: 'candles',
    status: 'confirmed',
    value: 3,
    source: 'S09 — src/selector/constants.ts DEFAULT_CONFIG.cooldownCandles = 3',
    knownBounds: { min: 0, max: null },
    behaviorIfAbsent: 'Cooldown non appliqué (cooldownUntil null).',
    riskEngineEffect: "Veto 'cooldown-active' tant que candleIndex < cooldownUntil.",
    required: false,
  },
  {
    id: 'invalidation.signal',
    type: 'rule (boolean)',
    unit: 'boolean',
    status: 'confirmed',
    value: true,
    source: 'S09 — sortie sur invalidation du signal (gestion de position du sélecteur).',
    knownBounds: null,
    behaviorIfAbsent: 'Règle documentée, appliquée au niveau sélecteur.',
    riskEngineEffect: 'Sortie sur invalidation du signal ; documentée, sans nouvel ordre.',
    required: false,
  },

  // --- Niveau 2 : pending (value: null, aucun défaut inventé) ---
  {
    id: 'risk-per-trade.pct',
    type: 'number',
    unit: 'fraction',
    status: 'pending',
    value: null,
    source: 'À valider — risque par trade non confirmé dans le dépôt connecté.',
    reason: 'Aucune valeur confirmée ; ne pas inventer de plafond par défaut.',
    knownBounds: null,
    behaviorIfAbsent: "Veto 'risk-per-trade-not-validated' → no-trade (sizing impossible).",
    riskEngineEffect: 'Sizing position impossible sans valeur → no-trade.',
    required: true,
  },
  {
    id: 'leverage.tiers',
    type: 'LeverageTier[]',
    unit: 'tier-table',
    status: 'pending',
    value: null,
    source: 'À valider — aucune table de levier par tier confirmée.',
    reason: 'Table absente du dépôt ; ne pas inventer de tiers ni de maxLeverage.',
    knownBounds: null,
    behaviorIfAbsent: "Veto 'leverage-not-validated' → no-trade.",
    riskEngineEffect: 'Résolution du tier de levier impossible → no-trade.',
    required: true,
  },
  {
    id: 'slippage.rate',
    type: 'number',
    unit: 'fraction',
    status: 'pending',
    value: null,
    source: 'À valider — aucun taux de slippage confirmé.',
    reason: 'Aucune valeur confirmée ; ne pas inventer de taux.',
    knownBounds: { min: 0, max: null },
    behaviorIfAbsent: "Veto 'slippage-not-validated' → no-trade.",
    riskEngineEffect: 'Estimation du coût de slippage impossible → no-trade.',
    required: true,
  },
  {
    id: 'fee.rate',
    type: 'number',
    unit: 'fraction',
    status: 'pending',
    value: null,
    source:
      'À valider — taux de frais injecté par paire (RiskMarketContext.feeRate / UniverseItem.feeRate).',
    reason: 'Frais réels non confirmés ; ne pas inventer de taux.',
    knownBounds: { min: 0, max: null },
    behaviorIfAbsent: "Veto 'fees-not-validated' → no-trade.",
    riskEngineEffect: 'Couverture des frais non vérifiable → no-trade.',
    required: true,
  },
  {
    id: 'emergency-brake.trigger-pct',
    type: 'number',
    unit: 'fraction',
    status: 'pending',
    value: null,
    source: "À valider — seuil de déclenchement de l'emergency brake non confirmé.",
    reason: 'Seuil non confirmé ; ne pas inventer de seuil.',
    knownBounds: { min: 0, max: 1 },
    behaviorIfAbsent:
      "L'arming automatique depuis un seuil reste désactivé ; l'état du brake est injecté explicitement (released/armed/tripped).",
    riskEngineEffect:
      "Aucun déclenchement automatique sans seuil validé ; veto 'emergency-brake-tripped' si l'état injecté est trippé.",
    required: false,
  },
  {
    id: 'calc.window',
    type: 'duration',
    unit: 'duration',
    status: 'pending',
    value: null,
    source: 'À valider — fenêtre exacte de calcul du drawdown 24 h / perte journalière.',
    reason: 'Fenêtre exacte (24 h) non confirmée dans le dépôt.',
    knownBounds: null,
    behaviorIfAbsent:
      'Le moteur reçoit des pourcentages déjà calculés (currentDrawdownPct / currentDailyLossPct) ; la fenêtre est définie par l’appelant.',
    riskEngineEffect: 'Aucun calcul de fenêtre interne ; dépend des valeurs injectées.',
    required: false,
  },
  {
    id: 'break-even.trigger-r',
    type: 'number',
    unit: 'r-multiple',
    status: 'pending',
    value: null,
    source: 'Exemple S09 (breakEvenTriggerR = 1) — ne pas transformer l’exemple en constante.',
    reason: 'Break-even théorique non validé.',
    knownBounds: null,
    behaviorIfAbsent: 'Break-even non appliqué (théorique).',
    riskEngineEffect: 'Aucun effet exécutable ; documenté comme théorique.',
    required: false,
  },
  {
    id: 'trailing.atr-mult',
    type: 'number',
    unit: 'atr-multiple',
    status: 'pending',
    value: null,
    source: 'Exemple S09 (trailingEnabled = true, trailAtrMult = 1.5) — non validé.',
    reason: 'Trailing théorique non validé.',
    knownBounds: null,
    behaviorIfAbsent: 'Trailing non appliqué (théorique).',
    riskEngineEffect: 'Aucun effet exécutable ; documenté comme théorique.',
    required: false,
  },
]

export function getRiskParameter(id: string): RiskParameter | undefined {
  return RISK_PARAMETER_REGISTRY.find((parameter) => parameter.id === id)
}

export function confirmedParameters(): readonly ConfirmedRiskParameter[] {
  return RISK_PARAMETER_REGISTRY.filter(isConfirmedParameter)
}

export function pendingParameters(): readonly PendingRiskParameter[] {
  return RISK_PARAMETER_REGISTRY.filter(isPendingParameter)
}

export function isParameterPending(id: string): boolean {
  const parameter = getRiskParameter(id)
  return parameter !== undefined && isPendingParameter(parameter)
}

export type ConfigGateResult = {
  verdict: 'paper-ok' | 'no-trade'
  passed: boolean
  /** Identifiants des paramètres obligatoires encore pending. */
  pendingRequired: readonly string[]
  reasons: readonly string[]
  executionAllowed: false
}

// Garde de configuration : refuse toute décision (no-trade) si un paramètre
// OBLIGATOIRE est encore pending dans la configuration réelle. Les paramètres
// confirmés (drawdown, perte journalière, kill-switch, executionAllowed) sont
// non nullables dans RiskConfig et ne peuvent pas être pending ici.
export function evaluateConfigGate(
  config: RiskConfig,
  feeRate: number | null,
): ConfigGateResult {
  const checks: ReadonlyArray<{ id: string; present: boolean; reason: string }> = [
    {
      id: 'risk-per-trade.pct',
      present: config.maxRiskPerTradePct !== null,
      reason: 'Risque par trade non validé (paramètre obligatoire pending).',
    },
    {
      id: 'leverage.tiers',
      present: config.leverageTiers !== null,
      reason: 'Levier par tier non validé (paramètre obligatoire pending).',
    },
    {
      id: 'slippage.rate',
      present: config.slippageRate !== null,
      reason: 'Slippage non validé (paramètre obligatoire pending).',
    },
    {
      id: 'fee.rate',
      present: feeRate !== null,
      reason: 'Frais non validés (paramètre obligatoire pending).',
    },
  ]

  const pendingRequired = checks.filter((check) => !check.present).map((check) => check.id)
  const reasons = checks.filter((check) => !check.present).map((check) => check.reason)
  const passed = pendingRequired.length === 0

  return {
    verdict: passed ? 'paper-ok' : 'no-trade',
    passed,
    pendingRequired,
    reasons,
    executionAllowed: false,
  }
}
