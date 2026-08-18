// Moteur paper — orchestration pure, locale, déterministe.
// Consulte le Risk Engine avant toute ouverture virtuelle ; aucun ordre réel,
// aucun broker, aucun réseau, aucun look-ahead.

import { evaluateRisk } from '../risk/engine'
import type { RiskAccountState, RiskConfig, RiskDecision, RiskMarketContext } from '../risk/types'
import type { EntryPlan, PaperDecision } from '../selector/types'
import type { OhlcvCandle } from '../sentinel/types'
import type { PaperConfig } from './config'
import { pendingPaperParameters } from './config'
import { deterministicPlanId } from './identifiers'
import { simulateFill } from './fill-simulator'
import { markToMarket } from './mark-to-market'
import { simulateExit, type ExitContext } from './exit-simulator'
import {
  computeDailyLossPct,
  computeDrawdownPct,
  computeFeeCost,
  computeGrossPnl,
  computeNetPnl,
  computeNotional,
  computeSlippageCost,
  isMartingaleViolation,
} from './position-ledger'
import {
  createPaperEvent,
  type PaperEvent,
  type PaperEventLog,
  type PaperEventType,
} from './paper-events'
import type { PaperDirection, PaperPlan, PaperPosition, VirtualAccount } from './types'

// Convention fail-closed (Sprint 16) : createPaperEvent retourne null sur entrée
// runtime invalide. L'événement est alors omis — aucun fallback, aucune
// exception, aucune génération de date ; le statut du plan/position reste intact.
function eventList(
  type: PaperEventType,
  positionId: string | null,
  occurredAt: string,
  reason: string,
): PaperEvent[] {
  const event = createPaperEvent(type, positionId, occurredAt, reason)
  return event === null ? [] : [event]
}

function buildPlan(
  decision: PaperDecision,
  state: PaperPlan['state'],
  reason: string,
  quantity: number | null,
  leverage: number | null,
  riskAmount: number | null,
  planTimestamp: string,
  direction: PaperDirection,
): PaperPlan {
  const entryPlan = decision.entryPlan
  return {
    id: deterministicPlanId(decision.symbol, direction, decision.strategy, planTimestamp),
    symbol: decision.symbol,
    direction,
    strategy: decision.strategy,
    state,
    entryPrice: entryPlan?.entryPrice ?? 0,
    stopLoss: entryPlan?.stopLoss ?? 0,
    takeProfit: entryPlan?.takeProfit ?? 0,
    quantity,
    leverage,
    riskPct: decision.riskPct,
    riskAmount,
    reason,
    executionAllowed: false,
  }
}

export type PlanResult = {
  plan: PaperPlan
  riskDecision: RiskDecision | null
  events: PaperEventLog
}

export function planPaperTrade(
  decision: PaperDecision,
  accountState: RiskAccountState,
  marketContext: RiskMarketContext,
  riskConfig: RiskConfig,
  paperConfig: PaperConfig,
  planTimestamp: string,
): PlanResult {
  const reject = (reason: string): PlanResult => {
    const plan = buildPlan(decision, 'rejected', reason, null, null, null, planTimestamp, 'long')
    return {
      plan,
      riskDecision: null,
      events: eventList('paper-plan-rejected', plan.id, planTimestamp, reason),
    }
  }

  const entryPlan: EntryPlan | null = decision.entryPlan
  if (entryPlan === null || decision.direction === 'none') {
    return reject('Plan incomplet (entryPlan absent ou direction none).')
  }

  const direction: PaperDirection = decision.direction

  if (!entryPlan.hasValidStopLoss) {
    return reject('Stop-loss obligatoire absent.')
  }

  const tpCoherent = direction === 'long'
    ? entryPlan.takeProfit > entryPlan.entryPrice
    : entryPlan.takeProfit < entryPlan.entryPrice
  if (!Number.isFinite(entryPlan.takeProfit) || !tpCoherent) {
    return reject('Take-profit incohérent avec la direction.')
  }

  if (paperConfig.killSwitchActive || riskConfig.killSwitchActive) {
    const plan = buildPlan(decision, 'blocked', 'Kill-switch actif : aucun nouveau plan paper.', null, null, null, planTimestamp, direction)
    return {
      plan,
      riskDecision: null,
      events: eventList('paper-kill-switch-blocked', plan.id, planTimestamp, plan.reason),
    }
  }

  const pending = pendingPaperParameters(paperConfig)
  if (pending.length > 0) {
    const reason = `Configuration pending : ${pending.join(', ')}.`
    const plan = buildPlan(decision, 'blocked', reason, null, null, null, planTimestamp, direction)
    return {
      plan,
      riskDecision: null,
      events: eventList('paper-risk-blocked', plan.id, planTimestamp, reason),
    }
  }

  // Le Risk Engine est consulté AVANT toute ouverture virtuelle.
  const riskDecision = evaluateRisk(decision, accountState, marketContext, riskConfig)
  if (riskDecision.verdict !== 'paper-ok') {
    const reason = `Risk Engine : ${riskDecision.vetoes.join(', ')}.`
    const plan = buildPlan(decision, 'blocked', reason, null, null, null, planTimestamp, direction)
    return {
      plan,
      riskDecision,
      events: eventList('paper-risk-blocked', plan.id, planTimestamp, reason),
    }
  }

  const quantity = riskDecision.sizing?.size ?? null
  const leverage = riskDecision.sizing?.leverage ?? paperConfig.leverage
  const riskAmount = riskDecision.sizing?.riskAmount ?? null
  const plan = buildPlan(decision, 'paper-planned', 'Plan paper validé.', quantity, leverage, riskAmount, planTimestamp, direction)

  return {
    plan,
    riskDecision,
    events: eventList('paper-plan-created', plan.id, planTimestamp, plan.reason),
  }
}

export type OpenResult = {
  position: PaperPosition | null
  account: VirtualAccount
  blockedReason: string | null
  events: PaperEventLog
}

export function openPaperPosition(
  plan: PaperPlan,
  candle: OhlcvCandle,
  marketContext: RiskMarketContext,
  riskConfig: RiskConfig,
  paperConfig: PaperConfig,
  account: VirtualAccount,
  previous?: { size: number; netPnl: number } | null,
): OpenResult {
  const fail = (reason: string, eventType: PaperEventType): OpenResult => ({
    position: null,
    account,
    blockedReason: reason,
    events: eventList(eventType, plan.id, candle.timestamp, reason),
  })

  if (plan.state !== 'paper-planned') {
    return fail('Plan non ouvert (état non planifié).', 'paper-plan-rejected')
  }
  if (paperConfig.killSwitchActive || riskConfig.killSwitchActive) {
    return fail('Kill-switch actif : ouverture bloquée.', 'paper-kill-switch-blocked')
  }
  if (account.balance === null) {
    return fail('Capital virtuel non initialisé (pending).', 'paper-risk-blocked')
  }
  if (plan.quantity === null) {
    return fail('Quantité non validée (sizing pending).', 'paper-risk-blocked')
  }

  const slippageRate = riskConfig.slippageRate
  const feeRate = marketContext.feeRate
  if (slippageRate === null) {
    return fail('Slippage non validé : ouverture bloquée.', 'paper-risk-blocked')
  }
  if (feeRate === null) {
    return fail('Frais non validés : ouverture bloquée.', 'paper-risk-blocked')
  }

  if (previous && isMartingaleViolation(previous.size, previous.netPnl, plan.quantity)) {
    return fail('Martingale interdit : taille supérieure après une perte.', 'paper-risk-blocked')
  }

  const fill = simulateFill(plan.direction, plan.entryPrice, slippageRate)
  if (fill.blocked) {
    return fail(fill.reason, 'paper-risk-blocked')
  }

  const notional = computeNotional(fill.fillPrice, plan.quantity)
  const entryFee = computeFeeCost(notional, feeRate)
  const entrySlippage = computeSlippageCost(notional, slippageRate)

  const position: PaperPosition = {
    id: plan.id,
    symbol: plan.symbol,
    direction: plan.direction,
    strategy: plan.strategy,
    state: 'paper-open',
    entryPrice: plan.entryPrice,
    fillPrice: fill.fillPrice,
    quantity: plan.quantity,
    stopLoss: plan.stopLoss,
    takeProfit: plan.takeProfit,
    leverage: plan.leverage,
    riskPct: plan.riskPct,
    riskAmount: plan.riskAmount,
    openedAt: candle.timestamp,
    closedAt: null,
    exitReason: null,
    fees: { entry: entryFee, exit: null },
    slippage: { entry: entrySlippage, exit: null },
    grossPnl: null,
    netPnl: null,
    unrealizedPnl: 0,
    drawdownPct: null,
    lastMarkPrice: null,
    executionAllowed: false,
  }

  const nextBalance = account.balance - entryFee - entrySlippage
  const nextAccount: VirtualAccount = {
    ...account,
    balance: nextBalance,
    exposure: account.exposure + notional,
    totalFees: account.totalFees + entryFee,
    totalSlippage: account.totalSlippage + entrySlippage,
    currentEquity: nextBalance,
    drawdownPct: computeDrawdownPct(nextBalance, account.peakEquity),
    dailyLossPct: computeDailyLossPct(account.initialBalance, nextBalance),
  }

  return {
    position,
    account: nextAccount,
    blockedReason: null,
    events: eventList('paper-position-opened', position.id, candle.timestamp, 'Position simulée ouverte.'),
  }
}

export type CloseResult = {
  position: PaperPosition
  account: VirtualAccount
  events: PaperEventLog
}

export function closePaperPosition(
  position: PaperPosition,
  exitDecision: { exitPrice: number | null; exitReason: PaperPosition['exitReason'] },
  candle: OhlcvCandle,
  marketContext: RiskMarketContext,
  riskConfig: RiskConfig,
  account: VirtualAccount,
): CloseResult {
  const exitPrice = exitDecision.exitPrice
  const exitReason = exitDecision.exitReason
  if (exitPrice === null || exitReason === null) {
    return { position, account, events: [] }
  }

  const feeRate = marketContext.feeRate
  const slippageRate = riskConfig.slippageRate
  const exitNotional = computeNotional(exitPrice, position.quantity)
  const entryFee = position.fees.entry ?? 0
  const exitFee = computeFeeCost(exitNotional, feeRate)
  const entrySlippage = position.slippage.entry ?? 0
  const exitSlippage = computeSlippageCost(exitNotional, slippageRate)
  const gross = computeGrossPnl(position.direction, position.fillPrice, exitPrice, position.quantity)
  const net = computeNetPnl(gross, entryFee + exitFee, entrySlippage + exitSlippage)

  const closed: PaperPosition = {
    ...position,
    state: 'paper-closed',
    closedAt: candle.timestamp,
    exitReason,
    fees: { entry: position.fees.entry, exit: exitFee },
    slippage: { entry: position.slippage.entry, exit: exitSlippage },
    grossPnl: gross,
    netPnl: net,
    unrealizedPnl: 0,
    lastMarkPrice: exitPrice,
  }

  const nextBalance = (account.balance ?? 0) + net
  const nextPeak = account.peakEquity !== null ? Math.max(account.peakEquity, nextBalance) : nextBalance
  const nextAccount: VirtualAccount = {
    ...account,
    balance: nextBalance,
    realizedPnl: account.realizedPnl + net,
    unrealizedPnl: 0,
    exposure: account.exposure - computeNotional(position.fillPrice, position.quantity),
    totalFees: account.totalFees + exitFee,
    totalSlippage: account.totalSlippage + exitSlippage,
    currentEquity: nextBalance,
    peakEquity: nextPeak,
    drawdownPct: computeDrawdownPct(nextBalance, nextPeak),
    dailyLossPct: computeDailyLossPct(account.initialBalance, nextBalance),
  }

  const events: PaperEvent[] = [
    ...eventList('paper-position-closed', position.id, candle.timestamp, `Sortie simulée : ${exitReason}.`),
  ]
  if (exitReason === 'stop-loss') {
    events.push(...eventList('paper-stop-triggered', position.id, candle.timestamp, 'Stop-loss simulé atteint.'))
  }
  if (exitReason === 'take-profit') {
    events.push(...eventList('paper-take-profit-triggered', position.id, candle.timestamp, 'Take-profit simulé atteint.'))
  }

  return { position: closed, account: nextAccount, events }
}

export function applyPartialClose(
  position: PaperPosition,
  candle: OhlcvCandle,
  fraction: number,
  marketContext: RiskMarketContext,
  riskConfig: RiskConfig,
  account: VirtualAccount,
): CloseResult {
  if (!Number.isFinite(fraction) || fraction <= 0 || fraction >= 1) {
    return { position, account, events: [] }
  }

  const exitPrice = candle.close
  const closedQuantity = position.quantity * fraction
  const remaining = position.quantity - closedQuantity

  const feeRate = marketContext.feeRate
  const slippageRate = riskConfig.slippageRate
  const exitNotional = computeNotional(exitPrice, closedQuantity)
  const entryFeePortion = (position.fees.entry ?? 0) * fraction
  const exitFee = computeFeeCost(exitNotional, feeRate)
  const entrySlippagePortion = (position.slippage.entry ?? 0) * fraction
  const exitSlippage = computeSlippageCost(exitNotional, slippageRate)
  const gross = computeGrossPnl(position.direction, position.fillPrice, exitPrice, closedQuantity)
  const net = computeNetPnl(gross, entryFeePortion + exitFee, entrySlippagePortion + exitSlippage)

  const fullyClosed = remaining <= 0
  const updated: PaperPosition = {
    ...position,
    state: fullyClosed ? 'paper-closed' : 'paper-partially-closed',
    quantity: remaining,
    closedAt: fullyClosed ? candle.timestamp : null,
    exitReason: fullyClosed ? 'partial-close' : 'partial-close',
    fees: { entry: (position.fees.entry ?? 0) * (1 - fraction), exit: fullyClosed ? exitFee : null },
    slippage: { entry: (position.slippage.entry ?? 0) * (1 - fraction), exit: fullyClosed ? exitSlippage : null },
    grossPnl: gross,
    netPnl: net,
    unrealizedPnl: fullyClosed ? 0 : gross,
    lastMarkPrice: exitPrice,
  }

  const nextBalance = (account.balance ?? 0) + net
  const nextPeak = account.peakEquity !== null ? Math.max(account.peakEquity, nextBalance) : nextBalance
  const nextAccount: VirtualAccount = {
    ...account,
    balance: nextBalance,
    realizedPnl: account.realizedPnl + net,
    unrealizedPnl: 0,
    exposure: account.exposure - computeNotional(position.fillPrice, closedQuantity),
    totalFees: account.totalFees + exitFee,
    totalSlippage: account.totalSlippage + exitSlippage,
    currentEquity: nextBalance,
    peakEquity: nextPeak,
    drawdownPct: computeDrawdownPct(nextBalance, nextPeak),
    dailyLossPct: computeDailyLossPct(account.initialBalance, nextBalance),
  }

  const events = eventList(
    fullyClosed ? 'paper-position-closed' : 'paper-position-updated',
    position.id,
    candle.timestamp,
    `Sortie partielle simulée (${(fraction * 100).toFixed(2)} %).`,
  )

  return { position: updated, account: nextAccount, events }
}

export function expirePlan(
  plan: PaperPlan,
  candleTimestamp: string,
  expiresAt: string,
): { plan: PaperPlan; events: PaperEventLog } {
  if (plan.state !== 'paper-planned') {
    return { plan, events: [] }
  }
  if (candleTimestamp <= expiresAt) {
    return { plan, events: [] }
  }
  return {
    plan: { ...plan, state: 'expired', reason: 'Plan expiré (fenêtre dépassée).' },
    events: eventList('paper-plan-rejected', plan.id, candleTimestamp, 'Plan expiré (fenêtre dépassée).'),
  }
}

export type ReplayResult = {
  position: PaperPosition | null
  account: VirtualAccount
  events: PaperEventLog
}

export function replayPosition(
  plan: PaperPlan,
  candles: readonly OhlcvCandle[],
  marketContext: RiskMarketContext,
  riskConfig: RiskConfig,
  paperConfig: PaperConfig,
  account: VirtualAccount,
  context: ExitContext = { signalInvalidated: false, regimeChanged: false },
): ReplayResult {
  if (candles.length === 0) {
    return { position: null, account, events: [] }
  }

  const open = openPaperPosition(plan, candles[0], marketContext, riskConfig, paperConfig, account)
  if (open.position === null) {
    return { position: null, account: open.account, events: open.events }
  }

  let position: PaperPosition = open.position
  let currentAccount: VirtualAccount = open.account
  let events: PaperEvent[] = [...open.events]

  for (let i = 1; i < candles.length; i++) {
    const candle = candles[i]
    position = markToMarket(position, candle)
    events.push(...eventList('paper-position-updated', position.id, candle.timestamp, 'Mark-to-market mis à jour.'))

    const exit = simulateExit(position, candle, context)
    if (exit.shouldExit) {
      const closed = closePaperPosition(position, exit, candle, marketContext, riskConfig, currentAccount)
      return {
        position: closed.position,
        account: closed.account,
        events: [...events, ...closed.events],
      }
    }
  }

  return { position, account: currentAccount, events }
}
