// 30 paires crypto/USD choisies (v1.0.0 — Phase 13).
//
// Périmètre documentaire : les 30 paires retenues (univers crypto/USD), avec
// classement par momentum et classe de volume, et un prix de référence
// SYNTHÉTIQUE (aucune lecture réelle). Toute valeur affichée est marquée
// `synthetic: true` : elle ne représente ni un cours, ni un volume réel.
// Aucun réseau, aucune horloge, aucun aléa — la lib est pure et déterministe.
// L'activation des données live réelles (Binance, CoinGecko, Alpha Vantage)
// reste une décision humaine explicite, hors de ce périmètre (v1.0.0 Phase 10).

export const TOP30_PAIRS_COUNT = 30

export type MomentumTier = 'élevé' | 'moyen' | 'suivi'
export type VolumeClass = 'élevé' | 'moyen' | 'faible'

export type Top30Pair = {
  symbol: string
  name: string
  rank: number // classement momentum du Selector (1 à 30)
  momentum: MomentumTier
  referencePrice: string // prix de référence synthétique, jamais réel
  volumeClass: VolumeClass
  synthetic: true
}

export const top30Pairs: readonly Top30Pair[] = [
  { symbol: 'BTC/USD', name: 'Bitcoin', rank: 1, momentum: 'élevé', referencePrice: '65 432,10', volumeClass: 'élevé', synthetic: true },
  { symbol: 'ETH/USD', name: 'Ethereum', rank: 2, momentum: 'élevé', referencePrice: '3 521,40', volumeClass: 'élevé', synthetic: true },
  { symbol: 'SOL/USD', name: 'Solana', rank: 3, momentum: 'élevé', referencePrice: '148,20', volumeClass: 'élevé', synthetic: true },
  { symbol: 'BNB/USD', name: 'BNB', rank: 4, momentum: 'élevé', referencePrice: '612,80', volumeClass: 'élevé', synthetic: true },
  { symbol: 'XRP/USD', name: 'XRP', rank: 5, momentum: 'élevé', referencePrice: '0,62', volumeClass: 'élevé', synthetic: true },
  { symbol: 'ADA/USD', name: 'Cardano', rank: 6, momentum: 'moyen', referencePrice: '0,45', volumeClass: 'élevé', synthetic: true },
  { symbol: 'DOGE/USD', name: 'Dogecoin', rank: 7, momentum: 'moyen', referencePrice: '0,16', volumeClass: 'élevé', synthetic: true },
  { symbol: 'AVAX/USD', name: 'Avalanche', rank: 8, momentum: 'moyen', referencePrice: '35,90', volumeClass: 'moyen', synthetic: true },
  { symbol: 'LINK/USD', name: 'Chainlink', rank: 9, momentum: 'moyen', referencePrice: '14,30', volumeClass: 'moyen', synthetic: true },
  { symbol: 'DOT/USD', name: 'Polkadot', rank: 10, momentum: 'moyen', referencePrice: '6,85', volumeClass: 'moyen', synthetic: true },
  { symbol: 'POL/USD', name: 'Polygon (POL)', rank: 11, momentum: 'moyen', referencePrice: '0,52', volumeClass: 'moyen', synthetic: true },
  { symbol: 'LTC/USD', name: 'Litecoin', rank: 12, momentum: 'moyen', referencePrice: '84,10', volumeClass: 'moyen', synthetic: true },
  { symbol: 'UNI/USD', name: 'Uniswap', rank: 13, momentum: 'moyen', referencePrice: '9,74', volumeClass: 'moyen', synthetic: true },
  { symbol: 'ATOM/USD', name: 'Cosmos', rank: 14, momentum: 'moyen', referencePrice: '8,12', volumeClass: 'moyen', synthetic: true },
  { symbol: 'XLM/USD', name: 'Stellar', rank: 15, momentum: 'moyen', referencePrice: '0,11', volumeClass: 'moyen', synthetic: true },
  { symbol: 'NEAR/USD', name: 'NEAR Protocol', rank: 16, momentum: 'moyen', referencePrice: '5,03', volumeClass: 'moyen', synthetic: true },
  { symbol: 'APT/USD', name: 'Aptos', rank: 17, momentum: 'moyen', referencePrice: '9,15', volumeClass: 'moyen', synthetic: true },
  { symbol: 'ARB/USD', name: 'Arbitrum', rank: 18, momentum: 'moyen', referencePrice: '0,78', volumeClass: 'moyen', synthetic: true },
  { symbol: 'OP/USD', name: 'Optimism', rank: 19, momentum: 'moyen', referencePrice: '1,94', volumeClass: 'moyen', synthetic: true },
  { symbol: 'FIL/USD', name: 'Filecoin', rank: 20, momentum: 'suivi', referencePrice: '4,67', volumeClass: 'moyen', synthetic: true },
  { symbol: 'ICP/USD', name: 'Internet Computer', rank: 21, momentum: 'suivi', referencePrice: '9,88', volumeClass: 'moyen', synthetic: true },
  { symbol: 'TRX/USD', name: 'TRON', rank: 22, momentum: 'suivi', referencePrice: '0,15', volumeClass: 'élevé', synthetic: true },
  { symbol: 'SHIB/USD', name: 'Shiba Inu', rank: 23, momentum: 'suivi', referencePrice: '0,000014', volumeClass: 'moyen', synthetic: true },
  { symbol: 'TON/USD', name: 'Toncoin', rank: 24, momentum: 'suivi', referencePrice: '6,20', volumeClass: 'moyen', synthetic: true },
  { symbol: 'SUI/USD', name: 'Sui', rank: 25, momentum: 'suivi', referencePrice: '1,12', volumeClass: 'moyen', synthetic: true },
  { symbol: 'INJ/USD', name: 'Injective', rank: 26, momentum: 'suivi', referencePrice: '24,60', volumeClass: 'faible', synthetic: true },
  { symbol: 'PEPE/USD', name: 'Pepe', rank: 27, momentum: 'suivi', referencePrice: '0,000012', volumeClass: 'moyen', synthetic: true },
  { symbol: 'WIF/USD', name: 'dogwifhat', rank: 28, momentum: 'suivi', referencePrice: '2,35', volumeClass: 'faible', synthetic: true },
  { symbol: 'AAVE/USD', name: 'Aave', rank: 29, momentum: 'suivi', referencePrice: '142,70', volumeClass: 'faible', synthetic: true },
  { symbol: 'MKR/USD', name: 'Maker', rank: 30, momentum: 'suivi', referencePrice: '2 284,00', volumeClass: 'faible', synthetic: true },
]

export function getTop30Pairs(): readonly Top30Pair[] {
  return top30Pairs
}

export function getTop30PairByRank(rank: number): Top30Pair | null {
  return top30Pairs.find((pair) => pair.rank === rank) ?? null
}

// Bornes du périmètre : exactement 30 paires, classement 1 à 30 sans doublon.
export function top30PairsAreValid(): boolean {
  const ranks = top30Pairs.map((pair) => pair.rank).sort((a, b) => a - b)
  return top30Pairs.length === TOP30_PAIRS_COUNT && ranks.every((rank, index) => rank === index + 1)
}
