// Risk Engine — constantes (déterministes, transparentes, non propriétaires).
// Seules les valeurs confirmées S09 sont codées en dur. Toute valeur « à valider »
// est null dans la configuration : aucun défaut n'est inventé.

import { DEFAULT_CONFIG } from '../selector/constants'
import type { RiskConfig } from './types'

// Seuil de drawdown opérationnel confirmé, identique au Risk Gate S09
// (DEFAULT_CONFIG.maxDrawdownPct = 0.10).
export const DRAWDOWN_OPERATIONAL_BRAKE = 0.1

// Valeur NON implémentée : MAX_DRAWDOWN_PCT = -25 est conservée uniquement dans la
// documentation comme source externe non confirmée (aucun effet exécutable).
// Voir docs/sprints/sprint-10-risk.md, section « Divergence documentée — drawdown ».

export const DEFAULT_RISK_CONFIG: RiskConfig = {
  maxDrawdownPct: DRAWDOWN_OPERATIONAL_BRAKE,
  maxDailyLossPct: DEFAULT_CONFIG.maxDailyLossPct,
  killSwitchActive: true,
  maxRiskPerTradePct: null,
  leverageTiers: null,
  slippageRate: null,
  emergencyBrakeTriggerPct: null,
}
