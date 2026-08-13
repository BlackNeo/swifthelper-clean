export const providerIds = ['okx', 'binance'] as const
export type ProviderId = (typeof providerIds)[number]

export const providerModes = ['demo-readonly'] as const
export type ProviderMode = (typeof providerModes)[number]

export const providerStatuses = [
  'available',
  'disabled',
  'unavailable',
  'timeout',
  'invalid-response',
] as const
export type ProviderStatus = (typeof providerStatuses)[number]

export type ReadonlyMarket = {
  symbol: string
  baseAsset: string
  quoteAsset: string
  status: 'active' | 'inactive'
}

export type ReadonlyBalance = {
  asset: string
  available: number
  locked: number
  source: 'demo'
}

export type ReadonlyProvider = {
  readonly id: ProviderId
  readonly mode: ProviderMode
  getStatus(): Promise<ProviderStatus>
  getMarkets(): Promise<readonly ReadonlyMarket[]>
  getBalances(): Promise<readonly ReadonlyBalance[]>
}

export type ProviderObservation = {
  providerId: ProviderId
  status: ProviderStatus
  receivedAt: string
  balances: readonly ReadonlyBalance[]
  isDemo: true
}
