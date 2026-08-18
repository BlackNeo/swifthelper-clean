import { describe, expect, test } from 'bun:test'
import type { MarketSnapshot, OhlcvCandle } from '../src/sentinel/types'
import { analyzeMarket } from '../src/sentinel/analyze'
import { detectRegime } from '../src/sentinel/regime-detector'

function candle(
  close: number,
  previousClose: number,
  timestamp: string,
  rangeRatio = 0.01,
  volume = 100,
): OhlcvCandle {
  const open = previousClose
  const high = Math.max(open, close) * (1 + rangeRatio / 2)
  const low = Math.min(open, close) * (1 - rangeRatio / 2)
  return { timestamp, open, high, low, close, volume }
}

function buildCandles(closes: number[], rangeRatio = 0.01, volume = 100): OhlcvCandle[] {
  return closes.map((close, index) => {
    const previousClose = index === 0 ? close : closes[index - 1]
    const timestamp = new Date(Date.UTC(2026, 7, 1, 0, index)).toISOString()
    return candle(close, previousClose, timestamp, rangeRatio, volume)
  })
}

function snapshot(
  id: string,
  symbol: string,
  closes: number[],
  rangeRatio = 0.01,
  volume = 100,
): MarketSnapshot {
  return {
    id,
    symbol,
    source: 'fixture',
    capturedAt: '2026-08-01T00:00:00.000Z',
    timeframe: '1h',
    candles: buildCandles(closes, rangeRatio, volume),
  }
}

const bullish = [100, 102, 104, 106, 108, 110, 112, 114, 116, 118]
const bearish = [118, 116, 114, 112, 110, 108, 106, 104, 102, 100]
const flat = [100, 100, 100, 100, 100, 100, 100, 100]
const transitioning = [100, 98, 96, 94, 92, 95, 99, 103]
const excessivelyVolatile = [100, 110, 120, 130, 140, 150]
const insufficient = [100, 101, 102]
const contradictory = [100, 120, 140, 160, 180, 200, 195, 190, 185]

describe('Swift Sentinel — analyse observe-only', () => {
  test('scénario haussier → bull / long / candidate', () => {
    const result = analyzeMarket(snapshot('s1', 'DEMO-ALPHA/SYN', bullish))
    expect(result.regime).toBe('bull')
    expect(result.direction).toBe('long')
    expect(result.opportunity).toBe('candidate')
    expect(result.dataQuality).toBe('valid')
    expect(result.confidence).toBeGreaterThanOrEqual(0.6)
    expect(result.executionAllowed).toBe(false)
  })

  test('scénario baissier → bear / short / candidate', () => {
    const result = analyzeMarket(snapshot('s2', 'DEMO-ALPHA/SYN', bearish))
    expect(result.regime).toBe('bear')
    expect(result.direction).toBe('short')
    expect(result.opportunity).toBe('candidate')
    expect(result.dataQuality).toBe('valid')
    expect(result.confidence).toBeGreaterThanOrEqual(0.6)
    expect(result.executionAllowed).toBe(false)
  })

  test('scénario neutre → neutral / none / none', () => {
    const result = analyzeMarket(snapshot('s3', 'DEMO-ALPHA/SYN', flat))
    expect(result.regime).toBe('neutral')
    expect(result.direction).toBe('none')
    expect(result.opportunity).toBe('none')
    expect(result.dataQuality).toBe('valid')
    expect(result.executionAllowed).toBe(false)
  })

  test('marché de transition → transition / none / watch', () => {
    const result = analyzeMarket(snapshot('s4', 'DEMO-ALPHA/SYN', transitioning))
    expect(result.regime).toBe('transition')
    expect(result.direction).toBe('none')
    expect(result.opportunity).toBe('watch')
    expect(result.executionAllowed).toBe(false)
  })

  test('volatilité excessive → aucune entrée, flag posé', () => {
    const result = analyzeMarket(
      snapshot('s5', 'DEMO-ALPHA/SYN', excessivelyVolatile, 0.2),
    )
    expect(result.opportunity).toBe('none')
    expect(result.riskFlags).toContain('excessive-volatility')
    expect(result.executionAllowed).toBe(false)
  })

  test('données insuffisantes → unknown / none / none', () => {
    const result = analyzeMarket(snapshot('s6', 'DEMO-ALPHA/SYN', insufficient))
    expect(result.regime).toBe('unknown')
    expect(result.direction).toBe('none')
    expect(result.opportunity).toBe('none')
    expect(result.dataQuality).toBe('incomplete')
    expect(result.riskFlags).toContain('insufficient-data')
    expect(result.confidence).toBe(0)
    expect(result.executionAllowed).toBe(false)
  })

  test('signal contradictoire → neutre, flag contradiction', () => {
    const result = analyzeMarket(snapshot('s7', 'DEMO-ALPHA/SYN', contradictory))
    expect(result.regime).toBe('neutral')
    expect(result.direction).toBe('none')
    expect(result.opportunity).toBe('none')
    expect(result.riskFlags).toContain('contradictory-signal')
    expect(result.executionAllowed).toBe(false)
  })

  test('executionAllowed est toujours false, quel que soit le scénario', () => {
    const scenarios: { closes: number[]; rangeRatio?: number }[] = [
      { closes: bullish },
      { closes: bearish },
      { closes: flat },
      { closes: transitioning },
      { closes: excessivelyVolatile, rangeRatio: 0.2 },
      { closes: insufficient },
      { closes: contradictory },
      { closes: [] },
    ]

    for (const scenario of scenarios) {
      const result = analyzeMarket(
        snapshot('sx', 'DEMO-ALPHA/SYN', scenario.closes, scenario.rangeRatio ?? 0.01),
      )
      expect(result.executionAllowed).toBe(false)
      expect(result.confidence).toBeGreaterThanOrEqual(0)
      expect(result.confidence).toBeLessThanOrEqual(1)
    }
  })

  test('le détecteur retourne une analyse neutre sur données vides', () => {
    const assessment = detectRegime([])
    expect(assessment.regime).toBe('unknown')
    expect(assessment.dataQuality).toBe('incomplete')
    expect(assessment.riskFlags).toContain('insufficient-data')
  })
})

describe('Swift Sentinel — déterminisme (propriété)', () => {
  test('deux appels identiques à analyzeMarket produisent une sortie structurellement égale', () => {
    const input = snapshot('s1', 'DEMO-ALPHA/SYN', bullish)
    const before = JSON.stringify(input)

    const first = analyzeMarket(input)
    const second = analyzeMarket(input)

    expect(second).toEqual(first)
    expect(second.snapshotId).toBe(first.snapshotId)
    expect(second.symbol).toBe(first.symbol)
    expect(second.source).toBe(first.source)
    expect(second.regime).toBe(first.regime)
    expect(second.direction).toBe(first.direction)
    expect(second.opportunity).toBe(first.opportunity)
    expect(second.confidence).toBe(first.confidence)
    expect(second.dataQuality).toBe(first.dataQuality)
    expect(second.reasons).toEqual(first.reasons)
    expect(second.riskFlags).toEqual(first.riskFlags)
    expect(second.executionAllowed).toBe(false)
    expect(JSON.stringify(input)).toBe(before)
  })
})
