import { describe, expect, test } from 'bun:test'
import { buildConsent, cookieCategories } from '../src/lib/cookies'

describe('Consentement cookies — logique pure', () => {
  test('trois catégories de cookies', () => {
    expect(cookieCategories).toEqual(['necessary', 'statistics', 'marketing'])
  })

  test('« tout accepter » active statistiques et marketing', () => {
    expect(buildConsent('all')).toEqual({ necessary: true, statistics: true, marketing: true })
  })

  test('« refuser » ne conserve que le nécessaire', () => {
    expect(buildConsent('necessary')).toEqual({ necessary: true, statistics: false, marketing: false })
  })
})
