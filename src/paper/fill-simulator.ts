// Remplissage simulé explicite : aucun ordre réel, aucun broker, aucun look-ahead.
// Le slippage théorique n'est appliqué que si le taux est validé.

import type { PaperDirection } from './types'

export type FillSimulation = {
  requestedPrice: number
  fillPrice: number
  slippagePerUnit: number | null
  blocked: boolean
  reason: string
}

export function simulateFill(
  direction: PaperDirection,
  requestedPrice: number,
  slippageRate: number | null,
): FillSimulation {
  if (!Number.isFinite(requestedPrice) || requestedPrice <= 0) {
    return { requestedPrice, fillPrice: requestedPrice, slippagePerUnit: null, blocked: true, reason: 'Prix demandé invalide.' }
  }

  if (slippageRate === null) {
    return {
      requestedPrice,
      fillPrice: requestedPrice,
      slippagePerUnit: null,
      blocked: true,
      reason: 'Slippage non validé (paramètre pending) : ouverture bloquée.',
    }
  }
  if (!Number.isFinite(slippageRate) || slippageRate < 0) {
    return { requestedPrice, fillPrice: requestedPrice, slippagePerUnit: null, blocked: true, reason: 'Slippage invalide.' }
  }

  const fillPrice = direction === 'long'
    ? requestedPrice * (1 + slippageRate)
    : requestedPrice * (1 - slippageRate)

  return {
    requestedPrice,
    fillPrice,
    slippagePerUnit: Math.abs(fillPrice - requestedPrice),
    blocked: false,
    reason: 'Remplissage simulé explicite.',
  }
}
