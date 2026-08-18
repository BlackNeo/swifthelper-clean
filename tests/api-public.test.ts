import { describe, expect, test } from 'bun:test'
import {
  getPublicApiStatus,
  getPublicConstantsForRole,
  publicConstants,
  publicApiProviders,
} from '../src/lib/api-public'

describe('API publiques — statut', () => {
  test('les fournisseurs documentés sont Binance, CoinGecko et Alpha Vantage', () => {
    expect(publicApiProviders).toEqual(['binance', 'coingecko', 'alphavantage'])
  })

  test('aucun appel réseau : statut toujours disabled', () => {
    expect(getPublicApiStatus()).toBe('disabled')
  })
})

describe('API publiques — accès par rôle', () => {
  test('viewer ne voit que la capitalisation', () => {
    expect(getPublicConstantsForRole('viewer').map((c) => c.id)).toEqual(['btc-market-cap'])
  })

  test('trader voit prix, volume et capitalisation', () => {
    expect(getPublicConstantsForRole('trader').map((c) => c.id)).toEqual([
      'btc-price',
      'btc-volume',
      'btc-market-cap',
    ])
  })

  test('pro voit prix, volume et capitalisation (pas d’indicateurs)', () => {
    expect(getPublicConstantsForRole('pro').map((c) => c.id)).toEqual([
      'btc-price',
      'btc-volume',
      'btc-market-cap',
    ])
  })

  test('admin voit en plus le RSI', () => {
    expect(getPublicConstantsForRole('admin').map((c) => c.id)).toEqual([
      'btc-price',
      'btc-volume',
      'btc-market-cap',
      'rsi-14',
    ])
  })

  test('super_admin voit comme admin (RSI inclus, SMA exclue)', () => {
    expect(getPublicConstantsForRole('super_admin').map((c) => c.id)).toEqual([
      'btc-price',
      'btc-volume',
      'btc-market-cap',
      'rsi-14',
    ])
  })

  test('god_mode voit toutes les constantes, y compris la SMA', () => {
    expect(getPublicConstantsForRole('god_mode').map((c) => c.id)).toEqual([
      'btc-price',
      'btc-volume',
      'btc-market-cap',
      'rsi-14',
      'sma-20',
    ])
  })
})

describe('API publiques — garde-fous', () => {
  test('aucun endpoint ne contient d’URL absolue (http/https)', () => {
    for (const constant of publicConstants) {
      expect(constant.endpoint, constant.id).not.toMatch(/:\/\//)
    }
  })

  test('getPublicConstantsForRole ne mute pas la source', () => {
    const before = JSON.stringify(publicConstants)
    getPublicConstantsForRole('god_mode')
    getPublicConstantsForRole('viewer')
    expect(JSON.stringify(publicConstants)).toBe(before)
  })
})
