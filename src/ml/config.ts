// Configuration du Machine Learner contrôlé (Sprint 13, étape 1).
// Aucun moteur actif, aucun modèle, aucun réseau : les flags restent
// documentaires et false. Tout paramètre pending est null + status "pending".

import type { MlMode, PendingParameter } from './types'

/** Flag documentaire : le learner est désactivé. Toujours false. */
export const IRC_ML_LEARNER_ENABLED = false

/** Flag documentaire : aucun export nightly ML. Toujours false. */
export const ML_EXPORT_NIGHTLY_ENABLED = false

export const DEFAULT_ML_MODE: MlMode = 'disabled'

export const DEFAULT_FEATURE_VERSION = 'features-v0.1'
export const DEFAULT_MODEL_VERSION = 'model-v0-shadow-none'

export type MlConfig = {
  learnerEnabled: boolean
  exportNightlyEnabled: boolean
  mode: MlMode
  featureVersion: string
  modelVersion: string
  maxShadowObservations: number
  pendingParameters: readonly PendingParameter[]
}

export const DEFAULT_ML_CONFIG: MlConfig = {
  learnerEnabled: IRC_ML_LEARNER_ENABLED,
  exportNightlyEnabled: ML_EXPORT_NIGHTLY_ENABLED,
  mode: DEFAULT_ML_MODE,
  featureVersion: DEFAULT_FEATURE_VERSION,
  modelVersion: DEFAULT_MODEL_VERSION,
  maxShadowObservations: 1000,
  pendingParameters: [
    { key: 'modelWeights', value: null, status: 'pending' },
    { key: 'trainingSetVersion', value: null, status: 'pending' },
    { key: 'confidenceThreshold', value: null, status: 'pending' },
  ],
}
