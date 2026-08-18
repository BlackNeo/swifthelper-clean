// Fonctionnement de la machine — contrat pur, désactivé, sans réseau ni ordre.
//
// 8 paires sélectionnées, 3 ordres maximum, arrêt d'urgence (termine les
// positions et met à disposition des rapports). Rien n'est exécuté en v1.0.0 :
// ces constantes décrivent le périmètre futur, jamais un comportement actif.

export const MACHINE_SELECTED_PAIRS = 8
export const MACHINE_MAX_ORDERS = 3

// Paires synthétiques de démonstration (aucune donnée réelle).
export const machinePairs: readonly string[] = [
  'BTC/USDT',
  'ETH/USDT',
  'SOL/USDT',
  'BNB/USDT',
  'XRP/USDT',
  'ADA/USDT',
  'DOGE/USDT',
  'AVAX/USDT',
]

export type EmergencyStopContract = {
  enabled: false
  terminatesPositions: false
  reportsAvailable: false
  // Chemin relatif du futur rapport (jamais d'URL absolue, aucun réseau).
  reportsEndpoint: string
}

export const emergencyStopContract: EmergencyStopContract = {
  enabled: false,
  terminatesPositions: false,
  reportsAvailable: false,
  reportsEndpoint: '/reports/emergency',
}

export function getEmergencyReport(): null {
  // Aucun rapport : l'arrêt d'urgence n'est jamais déclenché en v1.0.0.
  return null
}
