// Point d'entrée du Risk Engine (déterministe, local, paper-ready).
// Reçoit une PaperDecision du sélecteur et produit un RiskDecision explicable.
// executionAllowed est TOUJOURS false : aucune exécution n'est possible.

import type { PaperDecision } from '../selector/types'
import type { RiskAccountState, RiskConfig, RiskDecision, RiskMarketContext } from './types'
import { evaluateGuardrails } from './guardrails'

export function evaluateRisk(
  decision: PaperDecision,
  accountState: RiskAccountState,
  marketContext: RiskMarketContext,
  config: RiskConfig,
): RiskDecision {
  const result = evaluateGuardrails(decision, accountState, marketContext, config)

  return {
    symbol: decision.symbol,
    direction: decision.direction,
    strategy: decision.strategy,
    regime: decision.regime,
    score: decision.score,
    sizing: result.sizing,
    costs: result.costs,
    entryPlan: decision.entryPlan,
    vetoes: result.vetoes,
    vetoReasons: result.vetoReasons,
    guardrails: result.guardrails,
    killSwitch: config.killSwitchActive ? 'active' : 'released',
    emergencyBrake: accountState.emergencyBrake,
    verdict: result.verdict,
    executionAllowed: false,
  }
}

// ---------------------------------------------------------------------------
// Gestion SL/TP (Stop-Loss / Take-Profit) — v1.0.0 Phase 7 bis.
//
// Calcul des niveaux par trade puis surveillance des trades en cours :
//   - niveau SL = prix d'entrée × (1 − SL%) ;
//   - niveau TP = prix d'entrée × (1 + TP%) ;
//   - fermeture par SL si prix courant ≤ SL (perte plafonnée) ;
//   - fermeture par TP si prix courant ≥ TP (gain plafonné).
//
// Garde-fous : entrées invalides → `null` (fail-closed, aucune fermeture) ;
// aucune fermeture en dehors des seuils SL/TP ; le SL est évalué en premier
// (prudence côté perte). Fonctions pures, déterministes, sans réseau ni ordre.
// ---------------------------------------------------------------------------

export const DEFAULT_SL_PCT = 2 // stop-loss par défaut : −2 %
export const DEFAULT_TP_PCT = 4 // take-profit par défaut : +4 %

export type SlTpLevels = {
  stopLoss: number // prix de fermeture par SL
  takeProfit: number // prix de fermeture par TP
}

export type SlTpEvaluation =
  | { closed: false; reason: 'none' }
  | { closed: true; reason: 'sl' | 'tp'; closedAt: number }

function isValidLevelInput(entryPrice: number, slPct: number, tpPct: number): boolean {
  return (
    Number.isFinite(entryPrice) &&
    entryPrice > 0 &&
    Number.isFinite(slPct) &&
    slPct > 0 &&
    Number.isFinite(tpPct) &&
    tpPct > 0
  )
}

// Niveaux de SL/TP pour un trade donné. Retourne `null` si les entrées sont
// invalides (fail-closed : pas de niveau calculable, pas de fermeture).
export function computeSlTpLevels(
  entryPrice: number,
  slPct: number = DEFAULT_SL_PCT,
  tpPct: number = DEFAULT_TP_PCT,
): SlTpLevels | null {
  if (!isValidLevelInput(entryPrice, slPct, tpPct)) return null
  return {
    stopLoss: entryPrice * (1 - slPct / 100),
    takeProfit: entryPrice * (1 + tpPct / 100),
  }
}

// Surveillance d'un trade en cours : ferme le trade si le prix courant atteint
// le seuil de SL (perte) ou de TP (gain). Aucune fermeture hors des seuils.
export function monitorSlTp(
  entryPrice: number,
  currentPrice: number,
  slPct: number = DEFAULT_SL_PCT,
  tpPct: number = DEFAULT_TP_PCT,
): SlTpEvaluation {
  const levels = computeSlTpLevels(entryPrice, slPct, tpPct)
  if (levels === null || !Number.isFinite(currentPrice)) {
    return { closed: false, reason: 'none' }
  }
  // Le SL est évalué en premier : en cas de seuils dépassés simultanément
  // (données incohérentes), la fermeture côté perte est prioritaire.
  if (currentPrice <= levels.stopLoss) {
    return { closed: true, reason: 'sl', closedAt: levels.stopLoss }
  }
  if (currentPrice >= levels.takeProfit) {
    return { closed: true, reason: 'tp', closedAt: levels.takeProfit }
  }
  return { closed: false, reason: 'none' }
}
