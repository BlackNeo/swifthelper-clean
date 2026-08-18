import { describe, expect, test } from 'bun:test'
import {
  API_ALPHAVANTAGE_BASE,
  API_BINANCE_BASE,
  API_COINGECKO_BASE,
  createRateLimiter,
  fetchLivePublicConstants,
  parseAlphaVantageLastValue,
  parseBinancePrice,
  parseBinanceVolume,
  parseCoinGeckoMarketCap,
  type RateLimiter,
} from '../src/lib/api-public'

// Limiteur « illimité » frais pour les tests (aucun partage d'état).
function freshLimiter(): RateLimiter {
  return createRateLimiter(1_000, 60_000, () => 0)
}

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), { status: 200 })
}

const BINANCE_PRICE = { symbol: 'BTCUSDT', price: '65432.10' }
const BINANCE_24HR = { symbol: 'BTCUSDT', volume: '12345.6789' }
const COINGECKO_BTC = { market_data: { market_cap: { usd: 1_280_000_000_000 } } }
const AV_RSI = { 'Technical Analysis: RSI': { '2024-01-02': { RSI: '55.2' }, '2024-01-01': { RSI: '54.1' } } }
const AV_SMA = { 'Technical Analysis: SMA': { '2024-01-02': { SMA: '61000.5' } } }

describe('parseurs purs', () => {
  test('parseBinancePrice / parseBinanceVolume', () => {
    expect(parseBinancePrice(BINANCE_PRICE)).toBeCloseTo(65432.1)
    expect(parseBinanceVolume(BINANCE_24HR)).toBeCloseTo(12345.6789)
    expect(parseBinancePrice({ price: 'abc' })).toBeNull()
    expect(parseBinanceVolume({})).toBeNull()
    expect(parseBinancePrice(null)).toBeNull()
  })

  test('parseCoinGeckoMarketCap', () => {
    expect(parseCoinGeckoMarketCap(COINGECKO_BTC)).toBeCloseTo(1_280_000_000_000)
    expect(parseCoinGeckoMarketCap({ market_data: {} })).toBeNull()
    expect(parseCoinGeckoMarketCap({})).toBeNull()
  })

  test('parseAlphaVantageLastValue — dernier point de série, valeur numérique ou string', () => {
    expect(parseAlphaVantageLastValue(AV_RSI, 'Technical Analysis: RSI', 'RSI')).toBeCloseTo(55.2)
    expect(parseAlphaVantageLastValue(AV_SMA, 'Technical Analysis: SMA', 'SMA')).toBeCloseTo(61000.5)
    expect(parseAlphaVantageLastValue({}, 'Technical Analysis: RSI', 'RSI')).toBeNull()
    expect(parseAlphaVantageLastValue(AV_RSI, 'Série inconnue', 'RSI')).toBeNull()
  })
})

describe('fetchLivePublicConstants — mocks, aucun réseau réel', () => {
  test('Binance + CoinGecko OK, Alpha Vantage sans clé → skip (aucun appel AV)', async () => {
    const calls: string[] = []
    const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input)
      calls.push(url)
      if (url.includes('api.binance.com/api/v3/ticker/price')) return jsonResponse(BINANCE_PRICE)
      if (url.includes('api.binance.com/api/v3/ticker/24hr')) return jsonResponse(BINANCE_24HR)
      if (url.includes('api.coingecko.com')) return jsonResponse(COINGECKO_BTC)
      return jsonResponse({})
    }

    const result = await fetchLivePublicConstants({ fetcher, limiter: freshLimiter() })

    expect(result.rateLimited).toBe(false)
    expect(result.constants).toHaveLength(5)
    const byId = Object.fromEntries(result.constants.map((c) => [c.id, c]))
    expect(byId['btc-price'].status).toBe('ok')
    expect(byId['btc-price'].value).toBe('65432.10')
    expect(byId['btc-volume'].status).toBe('ok')
    expect(byId['btc-volume'].value).toBe('12345.6789')
    expect(byId['btc-market-cap'].status).toBe('ok')
    expect(byId['btc-market-cap'].value).toBe('1,280,000,000,000')
    expect(byId['rsi-14'].status).toBe('skip')
    expect(byId['sma-20'].status).toBe('skip')
    expect(calls.some((url) => url.includes('alphavantage'))).toBe(false)
  })

  test('Alpha Vantage avec clé → indicateurs récupérés', async () => {
    const calls: string[] = []
    const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input)
      calls.push(url)
      if (url.includes('api.binance.com/api/v3/ticker/price')) return jsonResponse(BINANCE_PRICE)
      if (url.includes('api.binance.com/api/v3/ticker/24hr')) return jsonResponse(BINANCE_24HR)
      if (url.includes('api.coingecko.com')) return jsonResponse(COINGECKO_BTC)
      if (url.includes('function=RSI')) return jsonResponse(AV_RSI)
      if (url.includes('function=SMA')) return jsonResponse(AV_SMA)
      return jsonResponse({})
    }

    const result = await fetchLivePublicConstants({
      fetcher,
      limiter: freshLimiter(),
      alphavantageApiKey: 'mock-key',
    })

    const byId = Object.fromEntries(result.constants.map((c) => [c.id, c]))
    expect(byId['rsi-14'].status).toBe('ok')
    expect(byId['rsi-14'].value).toBe('55.2')
    expect(byId['sma-20'].status).toBe('ok')
    expect(byId['sma-20'].value).toBe('61000.50')
    expect(calls.some((url) => url.includes('alphavantage') && url.includes('apikey=mock-key'))).toBe(true)
    // Aucune clé privée de broker dans les URLs.
    for (const url of calls) {
      expect(url).not.toMatch(/api[_-]?(key|secret)=[a-f0-9]{32,}/i)
    }
  })

  test('fallback : erreur réseau → valeur « — » pour Binance/CoinGecko, Alpha Vantage en skip, aucun throw', async () => {
    const fetcher = async (): Promise<Response> => {
      throw new Error('network-error')
    }
    const result = await fetchLivePublicConstants({ fetcher, limiter: freshLimiter() })
    expect(result.rateLimited).toBe(false)
    const binanceCoingecko = result.constants.filter((c) => c.provider !== 'alphavantage')
    const alphavantage = result.constants.filter((c) => c.provider === 'alphavantage')
    expect(binanceCoingecko.length).toBe(3)
    for (const constant of binanceCoingecko) {
      expect(constant.status).toBe('error')
      expect(constant.value).toBe('—')
    }
    expect(alphavantage.every((c) => c.status === 'skip')).toBe(true)
  })

  test('retry : un échec puis un succès par constante → ok', async () => {
    // Chaque URL échoue une fois (à sa première tentative), puis réussit.
    const failedOnce = new Set<string>()
    const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input)
      if (!failedOnce.has(url)) {
        failedOnce.add(url)
        throw new Error('network-error')
      }
      if (url.includes('api.binance.com/api/v3/ticker/price')) return jsonResponse(BINANCE_PRICE)
      if (url.includes('api.binance.com/api/v3/ticker/24hr')) return jsonResponse(BINANCE_24HR)
      if (url.includes('api.coingecko.com')) return jsonResponse(COINGECKO_BTC)
      return jsonResponse({})
    }

    const result = await fetchLivePublicConstants({ fetcher, limiter: freshLimiter() })
    const byId = Object.fromEntries(result.constants.map((c) => [c.id, c]))
    expect(byId['btc-price'].status).toBe('ok')
    expect(result.callsMade).toBe(6) // 3 constantes × (1 échec + 1 succès)
  })

  test('timeout : fetch qui n’écoute que le signal abort → erreur après timeout court', async () => {
    const hangingFetcher = async (_input: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('abort')))
      })

    const result = await fetchLivePublicConstants({
      fetcher: hangingFetcher,
      timeoutMs: 20,
      limiter: freshLimiter(),
    })
    // Binance/CoinGecko (3 constantes) : timeout → error ; Alpha Vantage sans
    // clé : skip (aucun appel, donc aucun timeout).
    expect(result.constants.filter((c) => c.provider !== 'alphavantage').every((c) => c.status === 'error')).toBe(true)
    expect(result.constants.filter((c) => c.provider === 'alphavantage').every((c) => c.status === 'skip')).toBe(true)
  })
})

describe('rate limiting (10/min)', () => {
  test('le budget est consommé puis la fenêtre se réinitialise (limiteur unitaire)', () => {
    let clock = 0
    const limiter = createRateLimiter(2, 60_000, () => clock)
    expect(limiter.tryAcquire().ok).toBe(true)
    expect(limiter.tryAcquire().ok).toBe(true)
    expect(limiter.tryAcquire().ok).toBe(false)
    // Avance de la fenêtre : le budget se réinitialise (2 slots pleins).
    clock += 60_000
    expect(limiter.tryAcquire().ok).toBe(true)
    expect(limiter.tryAcquire().ok).toBe(true)
    expect(limiter.tryAcquire().ok).toBe(false)
  })

  test('fetchLivePublicConstants s’arrête dès que le budget est épuisé', async () => {
    const limiter = createRateLimiter(2, 60_000, () => 0)
    const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input)
      if (url.includes('api.binance.com/api/v3/ticker/price')) return jsonResponse(BINANCE_PRICE)
      if (url.includes('api.binance.com/api/v3/ticker/24hr')) return jsonResponse(BINANCE_24HR)
      if (url.includes('api.coingecko.com')) return jsonResponse(COINGECKO_BTC)
      return jsonResponse({})
    }

    // Budget 2 : les 2 premières constantes passent, la 3e est rate-limited.
    const first = await fetchLivePublicConstants({ fetcher, limiter })
    expect(first.rateLimited).toBe(true)
    expect(first.constants).toHaveLength(2)
    expect(first.callsMade).toBe(2)
  })
})

describe('endpoints documentés', () => {
  test('les URLs de base correspondent aux fournisseurs publics', () => {
    expect(API_BINANCE_BASE).toBe('https://api.binance.com')
    expect(API_COINGECKO_BASE).toBe('https://api.coingecko.com')
    expect(API_ALPHAVANTAGE_BASE).toBe('https://www.alphavantage.co')
  })
})
