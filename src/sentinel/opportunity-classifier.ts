// Swift Sentinel — classifieur d'opportunité (observe-only, fonction pure).
// Ne produit jamais d'ordre ni d'exécution : il classe uniquement le niveau
// d'intérêt (watch / candidate / none) à partir de l'évaluation de régime.

import type { OpportunityLevel, RegimeAssessment, RiskFlag } from './types'
import { CANDIDATE_CONFIDENCE } from './constants'

export type OpportunityResult = {
  opportunity: OpportunityLevel
  reasons: readonly string[]
}

const blockingFlags: readonly RiskFlag[] = ['contradictory-signal', 'excessive-volatility']

export function classifyOpportunity(assessment: RegimeAssessment): OpportunityResult {
  const reasons: string[] = []

  if (assessment.dataQuality !== 'valid') {
    reasons.push('Opportunité refusée : données insuffisantes ou invalides.')
    return { opportunity: 'none', reasons }
  }

  if (assessment.riskFlags.includes('contradictory-signal')) {
    reasons.push('Opportunité refusée : signal contradictoire.')
    return { opportunity: 'none', reasons }
  }

  if (assessment.riskFlags.includes('excessive-volatility')) {
    reasons.push('Opportunité refusée : volatilité excessive, aucune entrée.')
    return { opportunity: 'none', reasons }
  }

  switch (assessment.regime) {
    case 'bull':
    case 'bear':
      if (assessment.confidence >= CANDIDATE_CONFIDENCE) {
        reasons.push(
          `Opportunité candidate (${assessment.regime}) : direction confirmée et confiance suffisante.`,
        )
        return { opportunity: 'candidate', reasons }
      }
      reasons.push(
        `Opportunité en surveillance (${assessment.regime}) : direction détectée mais confiance insuffisante.`,
      )
      return { opportunity: 'watch', reasons }
    case 'transition':
      reasons.push('Transition en cours : surveillance, aucune direction confirmée.')
      return { opportunity: 'watch', reasons }
    default:
      reasons.push('Aucune opportunité propre.')
      return { opportunity: 'none', reasons }
  }
}
