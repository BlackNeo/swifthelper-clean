// Validation des features ML (Sprint 13, étape 2).
// Pure, locale et déterministe : aucune horloge, aucun aléa, aucun réseau.
// Toute entrée invalide → valid false + raison explicite + prediction null +
// executionAllowed false. Aucune prédiction n'est produite sur une entrée
// invalide.

import { marketDirections, marketRegimes } from '../sentinel/types'
import { paperDecisions } from '../selector/types'
import { riskVerdicts } from '../risk/types'
import { mlModes } from './types'
import {
  ALLOWED_FEATURE_SOURCES,
  FEATURE_VERSION_PATTERN,
  type FeatureRejectionCode,
  type FeatureValidationResult,
} from './feature-contract'

type ScanRejection =
  | 'secret'
  | 'api-key'
  | 'email'
  | 'personal-data'
  | 'raw-identifier'
  | 'look-ahead'
  | 'live-data'
  | 'pending-parameter-used'

const SCAN_REASONS: Record<ScanRejection, string> = {
  secret: 'Secret détecté dans l’entrée',
  'api-key': 'Clé API détectée dans l’entrée',
  email: 'Email détecté dans l’entrée',
  'personal-data': 'Donnée personnelle détectée dans l’entrée',
  'raw-identifier': 'Identifiant brut détecté dans l’entrée',
  'look-ahead': 'Donnée look-ahead ou label détectée dans l’entrée',
  'live-data': 'Donnée live détectée dans l’entrée',
  'pending-parameter-used': 'Paramètre pending utilisé comme valeur effective',
}

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/
const SECRET_PATTERN = /\b(sk|pk|rk|ak)[_-][A-Za-z0-9]{12,}\b/i
const BEARER_PATTERN = /\bbearer\s+[A-Za-z0-9._-]{8,}\b/i

const FORBIDDEN_KEY_PATTERN =
  /secret|password|credential|api[-_]?key|token|email|birth|phone|address|ssn|passport|raw[-_]?id|user[-_]?id|account[-_]?id|session|look[-_]?ahead|label|future|pending|live/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isControlledTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && !Number.isNaN(Date.parse(value))
}

function isOneOf<T extends readonly string[]>(value: unknown, options: T): value is T[number] {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
}

function invalid(code: FeatureRejectionCode, reason: string): FeatureValidationResult {
  return { valid: false, code, reason, prediction: null, executionAllowed: false }
}

// Balayage récursif de l'entrée entière : clés et valeurs interdites.
function deepScan(value: unknown): ScanRejection | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = deepScan(item)
      if (nested) return nested
    }
    return null
  }
  if (!isRecord(value)) {
    if (typeof value === 'string') {
      if (EMAIL_PATTERN.test(value)) return 'email'
      if (SECRET_PATTERN.test(value) || BEARER_PATTERN.test(value)) return 'api-key'
    }
    return null
  }
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEY_PATTERN.test(key)) {
      if (/pending/i.test(key)) return 'pending-parameter-used'
      if (/email/i.test(key)) return 'email'
      if (/secret|password|credential/i.test(key)) return 'secret'
      if (/api[-_]?key|token/i.test(key)) return 'api-key'
      if (/birth|phone|address|ssn|passport/i.test(key)) return 'personal-data'
      if (/raw[-_]?id|user[-_]?id|account[-_]?id|session/i.test(key)) return 'raw-identifier'
      if (/look[-_]?ahead|label|future/i.test(key)) return 'look-ahead'
      if (/live/i.test(key)) return 'live-data'
    }
    if (isRecord(child) && child.status === 'pending') return 'pending-parameter-used'
    const nested = deepScan(child)
    if (nested) return nested
  }
  return null
}

export function validateMlFeatures(input: unknown): FeatureValidationResult {
  if (!isRecord(input)) return invalid('invalid-shape', 'Entrée non structurée')

  if (!isOneOf(input.mode, mlModes)) {
    return invalid('invalid-mode', `Mode inconnu ou interdit : ${String(input.mode)}`)
  }

  if (typeof input.symbol !== 'string' || input.symbol.trim() === '') {
    return invalid('invalid-shape', 'Symbole manquant')
  }

  if (typeof input.featureVersion !== 'string' || !FEATURE_VERSION_PATTERN.test(input.featureVersion)) {
    return invalid('invalid-feature-version', `FeatureVersion invalide : ${String(input.featureVersion)}`)
  }

  if (!isControlledTimestamp(input.controlledTimestamp)) {
    return invalid('invalid-controlled-timestamp', 'Timestamp contrôlé absent ou illisible')
  }
  const controlledTs = Date.parse(input.controlledTimestamp)

  if (!isRecord(input.snapshot)) return invalid('invalid-snapshot', 'Snapshot manquant')
  const snapshot = input.snapshot

  if (snapshot.source === 'live') return invalid('live-data', 'Donnée live interdite')
  if (!isOneOf(snapshot.source, ALLOWED_FEATURE_SOURCES)) {
    return invalid('invalid-snapshot', 'Source de snapshot non autorisée')
  }

  if (!isControlledTimestamp(snapshot.capturedAt)) return invalid('invalid-snapshot', 'capturedAt illisible')
  if (Date.parse(snapshot.capturedAt) > controlledTs) {
    return invalid('future-data', 'Snapshot capturé dans le futur')
  }

  if (!Array.isArray(snapshot.candles) || snapshot.candles.length === 0) {
    return invalid('invalid-snapshot', 'Aucune bougie de replay')
  }
  for (const candle of snapshot.candles) {
    if (!isRecord(candle)) return invalid('invalid-snapshot', 'Bougie non structurée')
    for (const key of ['open', 'high', 'low', 'close', 'volume']) {
      const value = candle[key]
      if (!isFiniteNumber(value)) {
        return invalid('non-finite-value', `Bougie ${String(candle.timestamp)} : ${key} non fini`)
      }
    }
    if ((candle.high as number) < (candle.low as number)) {
      return invalid('invalid-snapshot', 'high < low sur une bougie')
    }
    if ((candle.volume as number) < 0) return invalid('invalid-snapshot', 'volume négatif')
    if (!isControlledTimestamp(candle.timestamp)) {
      return invalid('invalid-snapshot', `Timestamp de bougie illisible : ${String(candle.timestamp)}`)
    }
    if (Date.parse(candle.timestamp) > controlledTs) {
      return invalid('future-data', `Bougie future : ${String(candle.timestamp)}`)
    }
  }

  if (!isOneOf(input.regime, marketRegimes)) return invalid('invalid-range', 'Régime inconnu')
  if (!isOneOf(input.direction, marketDirections)) return invalid('invalid-range', 'Direction inconnue')
  if (!isOneOf(input.riskVerdict, riskVerdicts)) return invalid('invalid-range', 'Verdict Risk Engine inconnu')
  if (!isOneOf(input.paperDecision, paperDecisions)) return invalid('invalid-range', 'Décision Paper inconnue')

  const selectorScore = input.selectorScore
  if (!isFiniteNumber(selectorScore)) return invalid('non-finite-value', 'selectorScore non fini')
  if (selectorScore < 0 || selectorScore > 100) {
    return invalid('invalid-range', 'score Selector hors bornes (0..100)')
  }

  const simulatedPnl = input.simulatedPnl
  if (simulatedPnl !== null && !isFiniteNumber(simulatedPnl)) {
    return invalid('non-finite-value', 'simulatedPnl non fini')
  }
  const drawdownPct = input.drawdownPct
  if (drawdownPct !== null && !isFiniteNumber(drawdownPct)) {
    return invalid('non-finite-value', 'drawdownPct non fini')
  }
  if (drawdownPct !== null && (drawdownPct < 0 || drawdownPct > 1)) {
    return invalid('invalid-range', 'drawdownPct hors bornes (0..1)')
  }

  if (!isRecord(input.indicators)) return invalid('invalid-shape', 'Indicateurs manquants')
  const indicators = input.indicators
  const numericIndicators = [
    'volume',
    'atr',
    'adx',
    'rsi',
    'emaFast',
    'emaSlow',
    'ichimoku',
    'liquidity',
    'feeRate',
    'slippageRate',
  ] as const
  for (const key of numericIndicators) {
    const value = indicators[key]
    if (value !== null && !isFiniteNumber(value)) {
      return invalid('non-finite-value', `Indicateur ${key} non fini`)
    }
  }
  if (indicators.volume !== null && (indicators.volume as number) < 0) return invalid('invalid-range', 'volume négatif')
  if (indicators.adx !== null && (indicators.adx as number) < 0) return invalid('invalid-range', 'adx négatif')
  if (indicators.rsi !== null && ((indicators.rsi as number) < 0 || (indicators.rsi as number) > 100)) {
    return invalid('invalid-range', 'rsi hors bornes (0..100)')
  }
  if (indicators.liquidity !== null && ((indicators.liquidity as number) < 0 || (indicators.liquidity as number) > 1)) {
    return invalid('invalid-range', 'liquidité hors bornes (0..1)')
  }
  if (indicators.feeRate !== null && (indicators.feeRate as number) < 0) return invalid('invalid-range', 'feeRate négatif')
  if (indicators.slippageRate !== null && (indicators.slippageRate as number) < 0) {
    return invalid('invalid-range', 'slippageRate négatif')
  }
  if (indicators.breakout !== null && typeof indicators.breakout !== 'boolean') {
    return invalid('invalid-range', 'breakout doit être booléen ou null')
  }

  const scan = deepScan(input)
  if (scan) return invalid(scan, SCAN_REASONS[scan])

  return { valid: true, executionAllowed: false }
}
