// Garde-fous drawdown 24 h et perte journalière (purs, déterministes).
// Une valeur absente ou non validée produit no-trade (aucun défaut inventé).

import type { VetoCheck } from './types'

export function checkDrawdown(
  currentDrawdownPct: number | null | undefined,
  maxDrawdownPct: number,
): VetoCheck {
  if (currentDrawdownPct === null || currentDrawdownPct === undefined) {
    return { passed: false, veto: 'drawdown-missing', reason: 'Drawdown absent (non fourni).' }
  }
  if (!Number.isFinite(currentDrawdownPct) || currentDrawdownPct < 0) {
    return {
      passed: false,
      veto: 'drawdown-not-validated',
      reason: 'Drawdown non validé (non fini ou négatif).',
    }
  }
  if (currentDrawdownPct >= maxDrawdownPct) {
    return {
      passed: false,
      veto: 'drawdown-limit',
      reason: `Drawdown ${(currentDrawdownPct * 100).toFixed(2)} % >= seuil ${(maxDrawdownPct * 100).toFixed(2)} %.`,
    }
  }
  return { passed: true, veto: null, reason: 'Drawdown sous le seuil.' }
}

export function checkDailyLoss(
  currentDailyLossPct: number | null | undefined,
  maxDailyLossPct: number,
): VetoCheck {
  if (currentDailyLossPct === null || currentDailyLossPct === undefined) {
    return {
      passed: false,
      veto: 'daily-loss-not-validated',
      reason: 'Perte journalière absente (non fournie).',
    }
  }
  if (!Number.isFinite(currentDailyLossPct) || currentDailyLossPct < 0) {
    return {
      passed: false,
      veto: 'daily-loss-not-validated',
      reason: 'Perte journalière non validée (non finie ou négative).',
    }
  }
  if (currentDailyLossPct >= maxDailyLossPct) {
    return {
      passed: false,
      veto: 'daily-loss-limit',
      reason: `Perte journalière ${(currentDailyLossPct * 100).toFixed(2)} % >= seuil ${(maxDailyLossPct * 100).toFixed(2)} %.`,
    }
  }
  return { passed: true, veto: null, reason: 'Perte journalière sous le seuil.' }
}
