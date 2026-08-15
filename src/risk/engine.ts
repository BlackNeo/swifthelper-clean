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
