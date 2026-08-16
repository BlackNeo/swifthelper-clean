// Feature contract (Sprint 13, étape 2).
// Définit ce qui est autorisé en entrée du Machine Learner et les codes de
// rejet. Aucune donnée interdite (secret, clé API, email, donnée personnelle,
// identifiant brut, donnée future, look-ahead, donnée live, paramètre pending
// utilisé comme valeur) n'est représentable ni acceptée.

import type { MlInput } from './types'
import { snapshotSources } from '../sentinel/types'

// Sources autorisées : replay local uniquement. Aucune source live.
export const ALLOWED_FEATURE_SOURCES = snapshotSources

export const FEATURE_CONTRACT_VERSION = 'features-v0.1'
export const FEATURE_VERSION_PATTERN = /^features-v\d+\.\d+$/

export type FeatureRejectionCode =
  | 'invalid-shape'
  | 'invalid-mode'
  | 'invalid-feature-version'
  | 'invalid-controlled-timestamp'
  | 'invalid-snapshot'
  | 'invalid-range'
  | 'non-finite-value'
  | 'secret'
  | 'api-key'
  | 'email'
  | 'personal-data'
  | 'raw-identifier'
  | 'future-data'
  | 'look-ahead'
  | 'live-data'
  | 'pending-parameter-used'

export type FeatureValidationResult =
  | { valid: true; executionAllowed: false }
  | {
      valid: false
      code: FeatureRejectionCode
      reason: string
      prediction: null
      executionAllowed: false
    }

// Le validateur consomme des entrées non typées afin de pouvoir rejeter tout
// objet inconnu (injecté) contenant une donnée interdite.
export type FeatureValidator = (input: unknown) => FeatureValidationResult

export type { MlInput }
