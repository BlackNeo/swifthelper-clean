// Suggestions de calibrage de machine — pur et statique, sans réseau ni aléa.
// Réservées à God Mode (voir `canSeeFullStrategy` / `getCalibrationSuggestions`).

import { requireRole, type UserRole } from './users'

export type CalibrationSuggestion = {
  id: string
  label: string
  recommended: string
  rationale: string
}

export const calibrationSuggestions: readonly CalibrationSuggestion[] = [
  {
    id: 'max-risk',
    label: 'Risque max par position',
    recommended: '≤ 2 %',
    rationale: 'Limite de perte unitaire prudente.',
  },
  {
    id: 'max-drawdown',
    label: 'Drawdown max',
    recommended: '≤ 10 %',
    rationale: 'Seuil de blocage des nouvelles entrées.',
  },
  {
    id: 'daily-loss',
    label: 'Perte journalière max',
    recommended: '≤ 5 %',
    rationale: 'Déclenche le veto de perte journalière.',
  },
  {
    id: 'pairs',
    label: 'Paires sélectionnées',
    recommended: '8',
    rationale: 'Fenêtre de sélection réduite et lisible.',
  },
  {
    id: 'orders',
    label: 'Ordres max simultanés',
    recommended: '3',
    rationale: 'Exposition limitée au démarrage.',
  },
]

export function getCalibrationSuggestions(role: UserRole): readonly CalibrationSuggestion[] {
  return requireRole(role, 'god_mode') ? calibrationSuggestions : []
}
