import { createDemoReadonlyProvider, demoProviderBalances, demoProviderMarkets } from './demo-readonly'

export const binanceReadonlyProvider = createDemoReadonlyProvider(
  'binance',
  demoProviderMarkets.binance,
  demoProviderBalances.binance,
)
