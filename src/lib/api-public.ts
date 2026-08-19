// API publiques (constantes de marché) — contrat pur + activation réseau.
//
// Partie « contrat » (conservée de v1.0.0) : fournisseurs documentés, constantes
// par rôle, valeurs synthétiques par défaut. Aucun appel réseau n'a lieu tant
// que `fetchLivePublicConstants` n'est pas appelé explicitement (opt-in).
//
// Partie « live » (v1.0.0 — Phase 10, exemption réseau contrôlée) : appels
// réels vers Binance (prix, volumes), CoinGecko (capitalisation) et Alpha
// Vantage (indicateurs techniques). Garde-fous : timeout (5 s), rate limiting
// (10 appels/minute), retry (1), fallback « — » sur erreur. Aucune clé privée
// de broker : seules les API publiques sont utilisées ; Alpha Vantage exige
// une clé gratuite, fournie par l'appelant (jamais stockée ici).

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
  // Statut déclaré par défaut : aucune lecture tant que l'appelant n'a pas
  // déclenché `fetchLivePublicConstants` (opt-in, Phase 10).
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

// ---------------------------------------------------------------------------
// Activation réseau (v1.0.0 — Phase 10)
// ---------------------------------------------------------------------------

// URLs de base des fournisseurs publics (chemins relatifs des endpoints dans
// `publicConstants`). Aucune clé privée n'y figure.
export const API_BINANCE_BASE = 'https://api.binance.com'
export const API_COINGECKO_BASE = 'https://api.coingecko.com'
export const API_ALPHAVANTAGE_BASE = 'https://www.alphavantage.co'

export const PUBLIC_API_TIMEOUT_MS = 5000 // timeout par appel (5 s)
export const PUBLIC_API_MAX_CALLS_PER_MINUTE = 10 // rate limiting (10/min)
export const PUBLIC_API_RETRY_COUNT = 1 // une seule relance par appel

export type LiveConstantStatus = 'ok' | 'error' | 'skip'

export type LiveConstant = {
  id: string
  label: string
  provider: PublicApiProvider
  unit: string
  value: string
  status: LiveConstantStatus
}

export type LiveFetchResult = {
  constants: readonly LiveConstant[]
  callsMade: number
  rateLimited: boolean
}

// Filtre un résultat live aux constantes visibles pour un rôle (Phase 12) :
// applique la même grille d'accès que `getPublicConstantsForRole` (viewer :
// capitalisation seule ; trader : + prix/volume ; admin/super_admin : + RSI ;
// god_mode : toutes les constantes). Fonction pure, testable sans réseau.
export function filterLiveConstantsForRole(result: LiveFetchResult, role: UserRole): LiveConstant[] {
  const visibleIds = new Set(getPublicConstantsForRole(role).map((constant) => constant.id))
  return result.constants.filter((constant) => visibleIds.has(constant.id))
}

// --- Rate limiter (fenêtre glissante simple, horloge injectable) ------------

export type RateLimiter = {
  tryAcquire(): { ok: boolean; retryAfterMs: number }
}

export function createRateLimiter(
  maxCalls: number = PUBLIC_API_MAX_CALLS_PER_MINUTE,
  windowMs: number = 60_000,
  now: () => number = () => performance.now(),
): RateLimiter {
  let windowStart = now()
  let count = 0
  return {
    tryAcquire() {
      const current = now()
      if (current - windowStart >= windowMs) {
        windowStart = current
        count = 0
      }
      if (count >= maxCalls) {
        return { ok: false, retryAfterMs: windowStart + windowMs - current }
      }
      count += 1
      return { ok: true, retryAfterMs: 0 }
    },
  }
}

// Limiteur partagé au niveau module : persiste entre les appels pour protéger
// réellement les API (10 appels/minute quelle que soit la fréquence des
// rafraîchissements). Les tests injectent un limiteur dédié (déterminisme).
const sharedPublicApiLimiter = createRateLimiter()

// --- Parseurs purs (testables sans réseau) ----------------------------------

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

export function parseBinancePrice(json: unknown): number | null {
  const record = asRecord(json)
  if (!record) return null
  // Binance renvoie `price` sous forme de chaîne décimale.
  return toFiniteNumber(record['price'])
}

export function parseBinanceVolume(json: unknown): number | null {
  const record = asRecord(json)
  if (!record) return null
  // Binance renvoie `volume` sous forme de chaîne décimale.
  return toFiniteNumber(record['volume'])
}

export function parseCoinGeckoMarketCap(json: unknown): number | null {
  const record = asRecord(json)
  const marketData = record ? asRecord(record['market_data']) : null
  const marketCap = marketData ? asRecord(marketData['market_cap']) : null
  const usd = marketCap ? marketCap['usd'] : undefined
  return typeof usd === 'number' && Number.isFinite(usd) ? usd : null
}

export function parseAlphaVantageLastValue(json: unknown, seriesKey: string, valueKey: string): number | null {
  const record = asRecord(json)
  const series = record ? asRecord(record[seriesKey]) : null
  if (!series) return null
  const dates = Object.keys(series).sort()
  if (dates.length === 0) return null
  const point = asRecord(series[dates[dates.length - 1]])
  return point ? toFiniteNumber(point[valueKey]) : null
}

// --- Descripteurs d'appels par constante ------------------------------------

type LiveEndpoint = {
  buildUrl: (avKey: string) => string
  parse: (json: unknown) => number | null
  format: (value: number) => string
  needsKey: boolean
}

const liveEndpoints: Record<string, LiveEndpoint> = {
  'btc-price': {
    buildUrl: () => `${API_BINANCE_BASE}/api/v3/ticker/price?symbol=BTCUSDT`,
    parse: parseBinancePrice,
    format: (value) => value.toFixed(2),
    needsKey: false,
  },
  'btc-volume': {
    buildUrl: () => `${API_BINANCE_BASE}/api/v3/ticker/24hr?symbol=BTCUSDT`,
    parse: parseBinanceVolume,
    format: (value) => value.toFixed(4),
    needsKey: false,
  },
  'btc-market-cap': {
    buildUrl: () => `${API_COINGECKO_BASE}/api/v3/coins/bitcoin`,
    parse: parseCoinGeckoMarketCap,
    format: (value) => Math.round(value).toLocaleString('en-US'),
    needsKey: false,
  },
  'rsi-14': {
    buildUrl: (avKey) =>
      `${API_ALPHAVANTAGE_BASE}/query?function=RSI&symbol=BTC&interval=daily&time_period=14&series_type=close&apikey=${avKey}`,
    parse: (json) => parseAlphaVantageLastValue(json, 'Technical Analysis: RSI', 'RSI'),
    format: (value) => value.toFixed(1),
    needsKey: true,
  },
  'sma-20': {
    buildUrl: (avKey) =>
      `${API_ALPHAVANTAGE_BASE}/query?function=SMA&symbol=BTC&interval=daily&time_period=20&series_type=close&apikey=${avKey}`,
    parse: (json) => parseAlphaVantageLastValue(json, 'Technical Analysis: SMA', 'SMA'),
    format: (value) => value.toFixed(2),
    needsKey: true,
  },
}

// --- Appels réseau (timeout, retry, fallback) --------------------------------

async function fetchJsonWithRetry(
  url: string,
  fetcher: typeof fetch,
  timeoutMs: number,
  retries: number,
): Promise<unknown> {
  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(timeoutMs) })
      if (!response.ok) throw new Error(`http-${response.status}`)
      return await response.json()
    } catch (error) {
      lastError = error
    }
  }
  throw lastError
}

function skipConstant(constant: PublicConstant): LiveConstant {
  return {
    id: constant.id,
    label: constant.label,
    provider: constant.provider,
    unit: constant.unit,
    value: constant.sampleValue,
    status: 'skip',
  }
}

function errorConstant(constant: PublicConstant): LiveConstant {
  return {
    id: constant.id,
    label: constant.label,
    provider: constant.provider,
    unit: constant.unit,
    value: constant.sampleValue,
    status: 'error',
  }
}

// Récupère une constante : chaque tentative réseau consomme un slot du rate
// limiter (le retry compte donc dans le budget « max 10 appels/minute »).
async function fetchOneConstant(
  constant: PublicConstant,
  fetcher: typeof fetch,
  timeoutMs: number,
  limiter: RateLimiter,
  avKey: string,
): Promise<{ constant: LiveConstant; callsMade: number } | { rateLimited: true }> {
  const endpoint = liveEndpoints[constant.id]
  if (!endpoint) return { constant: skipConstant(constant), callsMade: 0 }
  if (endpoint.needsKey && avKey.trim() === '') {
    // Alpha Vantage sans clé : constante non disponible (pas d'appel réseau).
    return { constant: skipConstant(constant), callsMade: 0 }
  }

  const url = endpoint.buildUrl(avKey)
  let lastError: unknown
  let attempts = 0

  for (let attempt = 0; attempt <= PUBLIC_API_RETRY_COUNT; attempt += 1) {
    const slot = limiter.tryAcquire()
    if (!slot.ok) return { rateLimited: true }
    attempts += 1
    try {
      const json = await fetchJsonWithRetry(url, fetcher, timeoutMs, 0) // retry géré ici (slot par tentative)
      const value = endpoint.parse(json)
      if (value === null) throw new Error('parse-failed')
      return {
        constant: {
          id: constant.id,
          label: constant.label,
          provider: constant.provider,
          unit: constant.unit,
          value: endpoint.format(value),
          status: 'ok',
        },
        callsMade: attempts,
      }
    } catch (error) {
      lastError = error
    }
  }

  void lastError
  // Fallback : valeur synthétique « — » (erreur réseau, timeout, parsing).
  return { constant: errorConstant(constant), callsMade: attempts }
}

// Récupère les constantes publiques en temps réel. `fetcher` et l'horloge du
// rate limiter sont injectables (tests sans réseau, déterminisme).
export async function fetchLivePublicConstants(opts?: {
  fetcher?: typeof fetch
  timeoutMs?: number
  alphavantageApiKey?: string
  limiter?: RateLimiter
}): Promise<LiveFetchResult> {
  const fetcher = opts?.fetcher ?? fetch
  const timeoutMs = opts?.timeoutMs ?? PUBLIC_API_TIMEOUT_MS
  const limiter = opts?.limiter ?? sharedPublicApiLimiter
  const avKey = opts?.alphavantageApiKey ?? ''

  const constants: LiveConstant[] = []
  let callsMade = 0
  let rateLimited = false

  for (const constant of publicConstants) {
    const result = await fetchOneConstant(constant, fetcher, timeoutMs, limiter, avKey)
    if ('rateLimited' in result) {
      rateLimited = true
      break
    }
    constants.push(result.constant)
    callsMade += result.callsMade
  }

  return { constants, callsMade, rateLimited }
}
