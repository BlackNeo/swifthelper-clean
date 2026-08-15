// Veto souverains : kill-switch, cooldown, plan d'entrée, stop-loss, take-profit.
// Chaque veto est catégorique et non contournable (y compris par un futur learner).

import type { EntryPlan, PaperDirection } from '../selector/types'
import type { VetoCheck } from './types'

export function checkKillSwitch(killSwitchActive: boolean): VetoCheck {
  if (killSwitchActive) {
    return { passed: false, veto: 'kill-switch-active', reason: 'Kill-switch actif.' }
  }
  return { passed: true, veto: null, reason: 'Kill-switch relâché.' }
}

export function checkCooldown(candleIndex: number, cooldownUntil: number | null): VetoCheck {
  if (cooldownUntil !== null && candleIndex < cooldownUntil) {
    return { passed: false, veto: 'cooldown-active', reason: 'Cooldown actif.' }
  }
  return { passed: true, veto: null, reason: 'Aucun cooldown actif.' }
}

export function checkEntryPlan(entryPlan: EntryPlan | null): VetoCheck {
  if (entryPlan === null) {
    return { passed: false, veto: 'invalid-entry-plan', reason: 'Plan d’entrée absent.' }
  }
  return { passed: true, veto: null, reason: 'Plan d’entrée présent.' }
}

export function checkStopLoss(entryPlan: EntryPlan | null): VetoCheck {
  if (entryPlan === null) {
    // Couvert par checkEntryPlan : pas de double veto.
    return { passed: true, veto: null, reason: 'Stop-loss : plan absent (voir plan d’entrée).' }
  }
  if (!entryPlan.hasValidStopLoss) {
    return { passed: false, veto: 'no-stop-loss', reason: 'Stop-loss absent ou invalide.' }
  }
  return { passed: true, veto: null, reason: 'Stop-loss valide.' }
}

export function checkTakeProfit(
  entryPlan: EntryPlan | null,
  direction: PaperDirection,
): VetoCheck {
  if (entryPlan === null || direction === 'none') {
    return { passed: true, veto: null, reason: 'Take-profit non évalué (pas de direction).' }
  }

  const takeProfit = entryPlan.takeProfit
  if (!Number.isFinite(takeProfit)) {
    return { passed: false, veto: 'tp-incoherent', reason: 'Take-profit non fini.' }
  }

  const incoherent =
    direction === 'long' ? takeProfit <= entryPlan.entryPrice : takeProfit >= entryPlan.entryPrice
  if (incoherent) {
    return {
      passed: false,
      veto: 'tp-incoherent',
      reason: 'Take-profit incohérent avec la direction.',
    }
  }
  return { passed: true, veto: null, reason: 'Take-profit cohérent.' }
}
