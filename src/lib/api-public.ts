// API publiques (constantes de marché) — contrat pur, sans réseau, sans URL.
//
// Les fournisseurs listés (Binance, CoinGecko, Alpha Vantage) sont documentés
// comme candidats mais restent `disabled` : aucune donnée distante n'est lue,
// aucune clé n'est requise. Les valeurs sont synthétiques (aucune donnée
// réelle), dans la continuité du mode `demo-readonly` des providers existants.
//
// Les « endpoints » sont des chemins relatifs (jamais d'URL absolue) afin de
// respecter le garde-fou réseau : aucune occurrence `http(s)://` dans `src/`.

import { requireRole, type UserRole } from './users'

export const publicApiProviders = ['binance', 'coingecko', 'alphavantage'] as const
export type PublicApiProvider = (typeof publicApiProviders)[number]

export type PublicApiStatus = 'disabled' | 'configured'

export type PublicConstant = {
  id: string
  label: string
  provider: PublicApiProvider
  endpoint: string
  unit: string
  minimumRole: UserRole
  sampleValue: string
}

export const publicConstants: readonly PublicConstant[] = [
  { id: 'btc-price', label: 'Prix BTC/USDT', provider: 'binance', endpoint: '/api/v3/ticker/price', unit: 'USDT', minimumRole: 'trader', sampleValue: '—' },
  { id: 'btc-volume', label: 'Volume BTC/USDT 24h', provider: 'binance', endpoint: '/api/v3/ticker/24hr', unit: 'BTC', minimumRole: 'trader', sampleValue: '—' },
  { id: 'btc-market-cap', label: 'Capitalisation BTC', provider: 'coingecko', endpoint: '/api/v3/coins/bitcoin', unit: 'USD', minimumRole: 'viewer', sampleValue: '—' },
  { id: 'rsi-14', label: 'RSI (14)', provider: 'alphavantage', endpoint: '/query', unit: 'index', minimumRole: 'admin', sampleValue: '—' },
  { id: 'sma-20', label: 'SMA (20)', provider: 'alphavantage', endpoint: '/query', unit: 'USDT', minimumRole: 'god_mode', sampleValue: '—' },
]

export function getPublicApiStatus(): PublicApiStatus {
  // Aucune lecture réseau autorisée en v1.0.0 : les fournisseurs restent désactivés.
  return 'disabled'
}

export type VisibleConstant = {
  id: string
  label: string
  provider: PublicApiProvider
  unit: string
  value: string
}

export function getPublicConstantsForRole(role: UserRole): VisibleConstant[] {
  return publicConstants
    .filter((constant) => requireRole(role, constant.minimumRole))
    .map((constant) => ({
      id: constant.id,
      label: constant.label,
      provider: constant.provider,
      unit: constant.unit,
      value: constant.sampleValue,
    }))
}
