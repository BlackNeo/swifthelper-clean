import type {
  ProviderId,
  ReadonlyBalance,
  ReadonlyMarket,
  ReadonlyProvider,
} from './types'

export const demoProviderMarkets: Readonly<Record<ProviderId, readonly ReadonlyMarket[]>> = {
  okx: Object.freeze([
    { symbol: 'DEMO-ALPHA/SYN', baseAsset: 'DEMO-ALPHA', quoteAsset: 'SYN', status: 'active' },
  ]),
  binance: Object.freeze([
    { symbol: 'DEMO-BETA/SYN', baseAsset: 'DEMO-BETA', quoteAsset: 'SYN', status: 'active' },
  ]),
}

export const demoProviderBalances: Readonly<Record<ProviderId, readonly ReadonlyBalance[]>> = {
  okx: Object.freeze([
    { asset: 'DEMO-ALPHA', available: 10, locked: 0, source: 'demo' },
  ]),
  binance: Object.freeze([
    { asset: 'DEMO-BETA', available: 20, locked: 0, source: 'demo' },
  ]),
}

export function createDemoReadonlyProvider(
  id: ProviderId,
  markets: readonly ReadonlyMarket[],
  balances: readonly ReadonlyBalance[],
): ReadonlyProvider {
  return Object.freeze({
    id,
    mode: 'demo-readonly' as const,
    getStatus: async () => 'disabled' as const,
    getMarkets: async () => [...markets],
    getBalances: async () => [...balances],
  })
}
