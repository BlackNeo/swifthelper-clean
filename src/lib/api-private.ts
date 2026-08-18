// API privées — réservées à l'exécution d'ordres en live, désactivées en v1.0.0.
//
// Ce module décrit uniquement le contrat et les garde-fous : aucun appel
// réseau, aucune exécution, aucune clé lue au runtime. Les clés privées sont
// attendues dans des variables d'environnement (jamais en clair dans le code).
//
// En v1.0.0, les ordres réels ne sont pas activés (paper-trading uniquement) :
// `executionAllowed` reste `false`, le kill-switch et le Risk/veto restent
// souverains. Toute activation nécessiterait une autorisation explicite et un
// environnement live distinct.

import { requireRole, type UserRole } from './users'

export const privateApiProviders = ['binance', 'okx'] as const
export type PrivateApiProvider = (typeof privateApiProviders)[number]

export type PrivateApiStatus = 'disabled' | 'live-only'

export type PrivateApiGuard = {
  executionAllowed: false
  killSwitchActive: true
  riskVetoSovereign: true
}

export const privateApiGuard: PrivateApiGuard = {
  executionAllowed: false,
  killSwitchActive: true,
  riskVetoSovereign: true,
}

export type PrivateApiConfig = {
  provider: PrivateApiProvider
  status: PrivateApiStatus
  // Noms des variables d'environnement attendues (jamais leur valeur).
  keyEnvVars: readonly string[]
  guard: PrivateApiGuard
}

export const privateApiConfigs: readonly PrivateApiConfig[] = [
  {
    provider: 'binance',
    status: 'disabled',
    keyEnvVars: ['PRIVATE_API_BINANCE_KEY', 'PRIVATE_API_BINANCE_SECRET'],
    guard: privateApiGuard,
  },
  {
    provider: 'okx',
    status: 'disabled',
    keyEnvVars: ['PRIVATE_API_OKX_KEY', 'PRIVATE_API_OKX_SECRET'],
    guard: privateApiGuard,
  },
]

export function getPrivateApiStatus(): PrivateApiStatus {
  // Toujours désactivé tant que le live n'est pas explicitement autorisé.
  return 'disabled'
}

// God Mode seul peut consulter la configuration des API privées ; les autres
// rôles ne reçoivent aucune configuration.
export function getPrivateApiConfig(role: UserRole): readonly PrivateApiConfig[] {
  return requireRole(role, 'god_mode') ? privateApiConfigs : []
}
