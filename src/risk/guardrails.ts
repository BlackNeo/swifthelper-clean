// Assemblage des garde-fous : collecte de toutes les vérifications en une liste
// explicable, puis dérivation du verdict (paper-ok | no-trade).

import type { EntryPlan, PaperDecision } from '../selector/types'
import type {
  CostEstimate,
  GuardrailCheck,
  LeverageTier,
  RiskAccountState,
  RiskConfig,
  RiskMarketContext,
  RiskVerdict,
  SizingProposal,
  VetoCheck,
  VetoCode,
} from './types'
import { checkDrawdown, checkDailyLoss } from './drawdown-guard'
import { checkEmergencyBrake } from './emergency-brake'
import { checkFees, checkSlippage, computeCosts } from './costs'
import { computeSizing, resolveLeverageTier } from './position-sizing'
import {
  checkCooldown,
  checkEntryPlan,
  checkKillSwitch,
  checkStopLoss,
  checkTakeProfit,
} from './veto'

function toGuardrail(id: string, label: string, check: VetoCheck): GuardrailCheck {
  return { id, label, passed: check.passed, reason: check.reason, veto: check.veto }
}

export type GuardrailsResult = {
  guardrails: readonly GuardrailCheck[]
  vetoes: readonly VetoCode[]
  vetoReasons: readonly string[]
  verdict: RiskVerdict
  sizing: SizingProposal | null
  costs: CostEstimate | null
  leverageTier: LeverageTier | null
}

export function evaluateGuardrails(
  decision: PaperDecision,
  accountState: RiskAccountState,
  marketContext: RiskMarketContext,
  config: RiskConfig,
): GuardrailsResult {
  const entryPlan: EntryPlan | null = decision.entryPlan

  const killCheck = checkKillSwitch(config.killSwitchActive)
  const brakeCheck = checkEmergencyBrake(accountState.emergencyBrake)
  const drawdownCheck = checkDrawdown(accountState.currentDrawdownPct, config.maxDrawdownPct)
  const dailyLossCheck = checkDailyLoss(accountState.currentDailyLossPct, config.maxDailyLossPct)
  const entryPlanCheck = checkEntryPlan(entryPlan)
  const stopLossCheck = checkStopLoss(entryPlan)
  const takeProfitCheck = checkTakeProfit(entryPlan, decision.direction)

  const sizingResult = computeSizing(accountState.equity, entryPlan, config.maxRiskPerTradePct)
  const sizingCheck: VetoCheck = {
    passed: sizingResult.veto === null,
    veto: sizingResult.veto,
    reason: sizingResult.reason,
  }

  let leverageTier: LeverageTier | null = null
  let leverageCheck: VetoCheck
  if (sizingResult.sizing === null) {
    leverageCheck = { passed: true, veto: null, reason: 'Levier non évalué (sizing absent).' }
  } else {
    const tierResult = resolveLeverageTier(sizingResult.sizing.leverage, config.leverageTiers)
    leverageTier = tierResult.tier
    leverageCheck = { passed: tierResult.veto === null, veto: tierResult.veto, reason: tierResult.reason }
  }

  const feeCheck = checkFees(marketContext.feeRate)
  const slippageCheck = checkSlippage(config.slippageRate)

  let costs: CostEstimate | null = null
  if (
    sizingResult.sizing !== null &&
    entryPlan !== null &&
    feeCheck.passed &&
    slippageCheck.passed &&
    marketContext.feeRate !== null &&
    config.slippageRate !== null
  ) {
    costs = computeCosts(
      entryPlan.entryPrice,
      sizingResult.sizing.size,
      marketContext.feeRate,
      config.slippageRate,
    )
  }

  const cooldownCheck = checkCooldown(accountState.candleIndex, accountState.cooldownUntil)

  const guardrails: readonly GuardrailCheck[] = [
    toGuardrail('kill-switch', 'Kill-switch', killCheck),
    toGuardrail('emergency-brake', 'Emergency brake', brakeCheck),
    toGuardrail('drawdown', 'Drawdown', drawdownCheck),
    toGuardrail('daily-loss', 'Perte journalière', dailyLossCheck),
    toGuardrail('entry-plan', 'Plan d’entrée', entryPlanCheck),
    toGuardrail('stop-loss', 'Stop-loss', stopLossCheck),
    toGuardrail('take-profit', 'Take-profit', takeProfitCheck),
    toGuardrail('sizing', 'Position sizing', sizingCheck),
    toGuardrail('leverage', 'Levier par tier', leverageCheck),
    toGuardrail('fees', 'Frais', feeCheck),
    toGuardrail('slippage', 'Slippage', slippageCheck),
    toGuardrail('cooldown', 'Cooldown', cooldownCheck),
  ]

  const vetoes: readonly VetoCode[] = guardrails.flatMap((guardrail) =>
    guardrail.veto === null ? [] : [guardrail.veto],
  )
  const vetoReasons: readonly string[] = guardrails
    .filter((guardrail) => !guardrail.passed)
    .map((guardrail) => guardrail.reason)
  const verdict: RiskVerdict = vetoes.length === 0 ? 'paper-ok' : 'no-trade'

  return {
    guardrails,
    vetoes,
    vetoReasons,
    verdict,
    sizing: sizingResult.sizing,
    costs,
    leverageTier,
  }
}
