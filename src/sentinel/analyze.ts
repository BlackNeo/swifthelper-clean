// Swift Sentinel — point d'entrée d'analyse (observe-only).
// Reçoit un snapshot OHLCV/état de marché et produit une analyse structurée.
// executionAllowed est TOUJOURS false : aucune exécution n'est possible.

import type { MarketAnalysis, MarketSnapshot } from './types'
import { detectRegime } from './regime-detector'
import { classifyOpportunity } from './opportunity-classifier'

export function analyzeMarket(snapshot: MarketSnapshot): MarketAnalysis {
  const assessment = detectRegime(snapshot.candles)
  const classification = classifyOpportunity(assessment)

  return {
    snapshotId: snapshot.id,
    symbol: snapshot.symbol,
    source: snapshot.source,
    regime: assessment.regime,
    direction: assessment.direction,
    opportunity: classification.opportunity,
    confidence: assessment.confidence,
    dataQuality: assessment.dataQuality,
    reasons: [...assessment.reasons, ...classification.reasons],
    riskFlags: assessment.riskFlags,
    executionAllowed: false,
  }
}
