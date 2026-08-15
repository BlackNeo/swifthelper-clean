// Frais et slippage : validation + estimation théorique (déterministe).
// Aucune valeur « à valider » n'est inventée : un taux absent ou invalide produit
// un veto. Le coût estimé n'est jamais imputé à un compte réel.

import type { CostEstimate, VetoCheck } from './types'

export function checkFees(feeRate: number | null | undefined): VetoCheck {
  if (feeRate === null || feeRate === undefined) {
    return { passed: false, veto: 'fees-not-validated', reason: 'Frais non validés (taux absent).' }
  }
  if (!Number.isFinite(feeRate) || feeRate < 0) {
    return { passed: false, veto: 'fees-not-validated', reason: 'Frais non validés (valeur invalide).' }
  }
  return { passed: true, veto: null, reason: 'Frais validés.' }
}

export function checkSlippage(slippageRate: number | null | undefined): VetoCheck {
  if (slippageRate === null || slippageRate === undefined) {
    return {
      passed: false,
      veto: 'slippage-not-validated',
      reason: 'Slippage non validé (taux absent).',
    }
  }
  if (!Number.isFinite(slippageRate) || slippageRate < 0) {
    return {
      passed: false,
      veto: 'slippage-not-validated',
      reason: 'Slippage non validé (valeur invalide).',
    }
  }
  return { passed: true, veto: null, reason: 'Slippage validé.' }
}

export function computeCosts(
  entryPrice: number,
  size: number,
  feeRate: number,
  slippageRate: number,
): CostEstimate | null {
  if (
    !Number.isFinite(entryPrice) ||
    entryPrice <= 0 ||
    !Number.isFinite(size) ||
    size <= 0 ||
    !Number.isFinite(feeRate) ||
    feeRate < 0 ||
    !Number.isFinite(slippageRate) ||
    slippageRate < 0
  ) {
    return null
  }

  const notional = entryPrice * size
  const feeCost = notional * feeRate
  const slippageCost = notional * slippageRate
  return { feeCost, slippageCost, totalCost: feeCost + slippageCost }
}
