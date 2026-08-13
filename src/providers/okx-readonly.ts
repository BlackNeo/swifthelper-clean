import { createDemoReadonlyProvider, demoProviderBalances, demoProviderMarkets } from './demo-readonly'

export const okxReadonlyProvider = createDemoReadonlyProvider(
  'okx',
  demoProviderMarkets.okx,
  demoProviderBalances.okx,
)
