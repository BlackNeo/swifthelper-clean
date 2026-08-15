// Position sizing et levier par tier (purs, déterministes).
// Le risque par trade et la table de levier sont des paramètres injectés :
// null signifie « non validé » et produit un veto (jamais un défaut inventé).

import type { EntryPlan } from '../selector/types'
import type { LeverageTier, SizingProposal, VetoCode } from './types'

export type SizingResult = {
  sizing: SizingProposal | null
  veto: VetoCode | null
  reason: string
}

export type LeverageTierResult = {
  tier: LeverageTier | null
  veto: VetoCode | null
  reason: string
}

export function computeSizing(
  equity: number,
  entryPlan: EntryPlan | null,
  maxRiskPerTradePct: number | null,
): SizingResult {
  if (entryPlan === null) {
    return { sizing: null, veto: 'invalid-entry-plan', reason: 'Plan d’entrée absent.' }
  }
  if (!Number.isFinite(equity) || equity <= 0) {
    return { sizing: null, veto: 'sizing-not-computable', reason: 'Équité invalide ou nulle.' }
  }
  if (maxRiskPerTradePct === null) {
    return {
      sizing: null,
      veto: 'risk-per-trade-not-validated',
      reason: 'Risque par trade non validé (paramètre injecté absent).',
    }
  }
  if (!Number.isFinite(maxRiskPerTradePct) || maxRiskPerTradePct <= 0) {
    return {
      sizing: null,
      veto: 'risk-per-trade-not-validated',
      reason: 'Risque par trade non validé (valeur invalide).',
    }
  }
  const riskPerUnit = entryPlan.riskPerUnit
  if (!Number.isFinite(riskPerUnit) || riskPerUnit <= 0) {
    return { sizing: null, veto: 'sizing-not-computable', reason: 'Risque par unité invalide.' }
  }
  if (!Number.isFinite(entryPlan.entryPrice) || entryPlan.entryPrice <= 0) {
    return { sizing: null, veto: 'sizing-not-computable', reason: 'Prix d’entrée invalide.' }
  }

  const riskAmount = equity * maxRiskPerTradePct
  const size = riskAmount / riskPerUnit
  const leverage = (size * entryPlan.entryPrice) / equity
  const riskPct = riskAmount / equity

  return {
    sizing: { size, riskPct, riskAmount, leverage },
    veto: null,
    reason: `Taille ${size.toFixed(4)} pour un risque de ${(riskPct * 100).toFixed(2)} % de l’équité.`,
  }
}

export function resolveLeverageTier(
  leverage: number,
  leverageTiers: readonly LeverageTier[] | null,
): LeverageTierResult {
  if (leverageTiers === null) {
    return {
      tier: null,
      veto: 'leverage-not-validated',
      reason: 'Levier par tier non validé (table absente).',
    }
  }
  if (!Number.isFinite(leverage) || leverage <= 0) {
    return { tier: null, veto: 'leverage-tier-undefined', reason: 'Levier non calculable.' }
  }

  const sorted = [...leverageTiers].sort((a, b) => a.maxLeverage - b.maxLeverage)
  const match = sorted.find((tier) => tier.maxLeverage >= leverage)
  if (match === undefined) {
    return {
      tier: null,
      veto: 'leverage-tier-undefined',
      reason: 'Aucun tier ne couvre le levier demandé.',
    }
  }
  return { tier: match, veto: null, reason: `Tier ${match.tier} (levier max ${match.maxLeverage}).` }
}
