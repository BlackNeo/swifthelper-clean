import { describe, expect, test } from 'bun:test'
import { landingFeatures, pricingTiers } from '../src/lib/landing'

describe('Landing page — données', () => {
  test('quatre fonctionnalités publiques documentées', () => {
    expect(landingFeatures.map((feature) => feature.id)).toEqual([
      'determinism',
      'guardrails',
      'paper',
      'repro',
    ])
  })

  test('trois niveaux de pricing ordonnés', () => {
    expect(pricingTiers.map((tier) => tier.id)).toEqual(['free', 'pro', 'group'])
  })

  test('le mode God Mode n’est pas affiché publiquement', () => {
    const serialized = JSON.stringify(pricingTiers)
    expect(serialized).not.toMatch(/god[ _-]?mode/i)
  })

  test('la documentation publique ne révèle pas la stratégie', () => {
    const serialized = JSON.stringify({ landingFeatures, pricingTiers })
    expect(serialized).not.toMatch(/sentinel|selector|sharpe|drawdown|regime|opportunity/i)
  })

  test('les données restent immuables à la lecture', () => {
    const before = JSON.stringify({ landingFeatures, pricingTiers })
    landingFeatures.map((feature) => feature.id)
    pricingTiers.map((tier) => tier.name)
    expect(JSON.stringify({ landingFeatures, pricingTiers })).toBe(before)
  })
})
