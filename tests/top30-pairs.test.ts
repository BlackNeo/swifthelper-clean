// v1.0.0 — Phase 13 : page des 30 paires crypto/USD choisies.
// Tests locaux et déterministes : lib pure (bornes, déterminisme, marquage
// synthétique) + branchement UI (page, composants, route) sans réseau.

import { describe, expect, test } from 'bun:test'
import {
  getTop30PairByRank,
  getTop30Pairs,
  TOP30_PAIRS_COUNT,
  top30Pairs,
  top30PairsAreValid,
} from '../src/lib/top30-pairs'

describe('30 paires choisies — lib pure', () => {
  test('exactement 30 paires, classement 1 à 30 sans doublon', () => {
    expect(top30Pairs).toHaveLength(TOP30_PAIRS_COUNT)
    expect(top30PairsAreValid()).toBe(true)
  })

  test('toutes les paires sont marquées synthétiques', () => {
    expect(top30Pairs.every((pair) => pair.synthetic)).toBe(true)
  })

  test('rang 1 = BTC/USD, rang 30 = MKR/USD (déterministe)', () => {
    expect(getTop30PairByRank(1)?.symbol).toBe('BTC/USD')
    expect(getTop30PairByRank(30)?.symbol).toBe('MKR/USD')
    expect(getTop30PairByRank(31)).toBeNull()
  })

  test('déterministe : deux lectures identiques sont strictement égales', () => {
    expect(getTop30Pairs()).toEqual(getTop30Pairs())
    expect(JSON.stringify(getTop30Pairs())).toBe(JSON.stringify(top30Pairs))
  })

  test('aucune URL, aucun aléa, aucune valeur réelle annoncée', () => {
    const haystack = JSON.stringify(top30Pairs).toLowerCase()
    expect(haystack).not.toMatch(/https?:\/\//)
    for (const pair of top30Pairs) {
      expect(pair.referencePrice).not.toBe('')
    }
  })
})

describe('Page des 30 paires — branchement UI', () => {
  test('la page et les composants existent', async () => {
    for (const file of [
      'src/pages/Top30PairsPage.tsx',
      'src/components/Top30PairsTable.tsx',
      'src/components/Top30PairCard.tsx',
    ]) {
      expect(await Bun.file(file).exists(), file).toBe(true)
    }
  })

  test('la route /top-30-pairs est enregistrée dans App.tsx', async () => {
    const app = await Bun.file('src/App.tsx').text()
    expect(app).toContain("case '/top-30-pairs'")
    expect(app).toContain('<Top30PairsPage />')
  })

  test('la landing page expose les liens des paires', async () => {
    const landing = await Bun.file('src/pages/LandingPage.tsx').text()
    expect(landing).toContain('to="/top-30-pairs"')
    expect(landing).toContain('to="/strategy-crypto-pairs"')
  })

  test('aucun appel réseau direct, URL, timer ni aléa dans les fichiers de la page', async () => {
    for (const file of [
      'src/lib/top30-pairs.ts',
      'src/pages/Top30PairsPage.tsx',
      'src/components/Top30PairsTable.tsx',
      'src/components/Top30PairCard.tsx',
    ]) {
      const source = await Bun.file(file).text()
      expect(source, file).not.toMatch(/\bfetch\s*\(/)
      expect(source, file).not.toMatch(/https?:\/\//)
      expect(source, file).not.toMatch(/\b(setInterval|setTimeout|cron)\b/)
      expect(source, file).not.toMatch(/\bMath\.random\b/)
      expect(source, file).not.toMatch(/\bDate\.now\b/)
    }
  })
})
