// Univers de démonstration : 30 paires synthétiques, générées de façon
// déterministe (aucun aléa non reproductible, aucune donnée réelle).

import type { MarketSnapshot, OhlcvCandle } from '../sentinel/types'
import type { UniverseItem } from '../selector/types'

const SYMBOLS = [
  'BTC/USDT',
  'ETH/USDT',
  'SOL/USDT',
  'BNB/USDT',
  'XRP/USDT',
  'ADA/USDT',
  'DOGE/USDT',
  'AVAX/USDT',
  'DOT/USDT',
  'LINK/USDT',
  'MATIC/USDT',
  'LTC/USDT',
  'UNI/USDT',
  'ATOM/USDT',
  'XLM/USDT',
  'ETC/USDT',
  'FIL/USDT',
  'NEAR/USDT',
  'APT/USDT',
  'ARB/USDT',
  'OP/USDT',
  'INJ/USDT',
  'TIA/USDT',
  'SEI/USDT',
  'SUI/USDT',
  'PEPE/USDT',
  'SHIB/USDT',
  'TON/USDT',
  'TRX/USDT',
  'HBAR/USDT',
] as const

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function syntheticCandles(seed: number, count: number): OhlcvCandle[] {
  const rand = mulberry32(seed)
  let price = 20 + rand() * 180
  const drift = (rand() - 0.5) * 0.01
  const start = Date.UTC(2026, 7, 1)
  const candles: OhlcvCandle[] = []

  for (let i = 0; i < count; i++) {
    const open = price
    const change = drift + (rand() - 0.5) * 0.04
    const close = open * (1 + change)
    const high = Math.max(open, close) * (1 + rand() * 0.015)
    const low = Math.min(open, close) * (1 - rand() * 0.015)
    const volume = 80 + rand() * 400
    candles.push({
      timestamp: new Date(start + i * 3_600_000).toISOString(),
      open,
      high,
      low,
      close,
      volume,
    })
    price = close
  }

  return candles
}

export const demoUniverse: readonly UniverseItem[] = SYMBOLS.map((symbol, index) => ({
  symbol,
  snapshot: {
    id: `demo-${symbol.replace('/', '-')}`,
    symbol,
    source: 'demo',
    capturedAt: '2026-08-05T12:00:00.000Z',
    timeframe: '1h',
    candles: syntheticCandles(index + 1, 90),
  } satisfies MarketSnapshot,
  liquidity: 0.3 + ((index % 8) / 8) * 0.7,
  feeRate: 0.001,
}))
