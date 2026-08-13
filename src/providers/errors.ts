import type { ProviderId, ProviderMode } from './types'

export const providerErrorCodes = [
  'unavailable',
  'timeout',
  'invalid-response',
  'unknown',
] as const
export type ProviderErrorCode = (typeof providerErrorCodes)[number]

export type ReadonlyProviderError = {
  providerId: ProviderId
  mode: ProviderMode
  code: ProviderErrorCode
  message: string
  occurredAt: string
}

const safeMessages: Record<ProviderErrorCode, string> = {
  unavailable: 'Le provider candidat est indisponible en mode démo.',
  timeout: 'Le délai de lecture du provider candidat est dépassé en mode démo.',
  'invalid-response': 'La réponse démo du provider candidat est invalide.',
  unknown: 'Une erreur contrôlée a été rencontrée par le provider candidat.',
}

export function createProviderError(
  providerId: ProviderId,
  code: ProviderErrorCode,
  occurredAt: string,
): ReadonlyProviderError {
  return {
    providerId,
    mode: 'demo-readonly',
    code,
    message: safeMessages[code],
    occurredAt,
  }
}
