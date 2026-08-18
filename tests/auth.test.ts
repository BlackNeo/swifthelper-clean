import { describe, expect, test } from 'bun:test'
import {
  createAuthStore,
  hashPin,
  MAX_ATTEMPTS_PER_WINDOW,
  RATE_LIMIT_WINDOW_MS,
  type AuthStore,
} from '../src/lib/auth'

// Identifiants de démonstration. Le PIN n'existe en clair que dans ce fichier
// de test (nécessaire pour vérifier la connexion), jamais dans `src/` ni dans
// la documentation : seuls les hachages y sont stockés.
const GOD_MODE_IDENTIFIER = 'zsd'
const GOD_MODE_PIN = '26842486'

function freshStore(): AuthStore {
  return createAuthStore()
}

describe('Auth PIN — déterminisme du hachage', () => {
  test('hashPin est déterministe pour un PIN identique', async () => {
    const first = await hashPin(GOD_MODE_PIN)
    const second = await hashPin(GOD_MODE_PIN)
    expect(second).toBe(first)
  })

  test('hashPin produit un digest SHA-256 (64 hexadécimaux)', async () => {
    const digest = await hashPin(GOD_MODE_PIN)
    expect(digest).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('Auth PIN — connexion God Mode', () => {
  test('identifiant + PIN corrects produisent une session god_mode', async () => {
    const store = freshStore()
    const result = await store.login(GOD_MODE_IDENTIFIER, GOD_MODE_PIN, 1_000)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.session.identifier).toBe(GOD_MODE_IDENTIFIER)
      expect(result.session.role).toBe('god_mode')
      expect(result.session.issuedAt).toBe(1_000)
    }
  })

  test('un PIN incorrect est refusé sans session', async () => {
    const store = freshStore()
    const result = await store.login(GOD_MODE_IDENTIFIER, '00000000', 1_000)
    expect(result).toEqual({ ok: false, error: 'invalid_pin' })
  })

  test('un identifiant inconnu est refusé', async () => {
    const store = freshStore()
    const result = await store.login('inconnu', GOD_MODE_PIN, 1_000)
    expect(result).toEqual({ ok: false, error: 'unknown_user' })
  })
})

describe('Auth PIN — rate limiting', () => {
  test('la tentative au-delà de la limite est refusée (rate_limited)', async () => {
    const store = freshStore()
    for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_WINDOW; attempt++) {
      const result = await store.login(GOD_MODE_IDENTIFIER, '00000000', 1_000 + attempt)
      expect(result).toEqual({ ok: false, error: 'invalid_pin' })
    }
    const limited = await store.login(GOD_MODE_IDENTIFIER, GOD_MODE_PIN, 1_000 + MAX_ATTEMPTS_PER_WINDOW)
    expect(limited).toEqual({ ok: false, error: 'rate_limited' })
  })

  test('la fenêtre glissante réautorise après expiration', async () => {
    const store = freshStore()
    for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_WINDOW; attempt++) {
      await store.login(GOD_MODE_IDENTIFIER, '00000000', 1_000)
    }
    const afterWindow = 1_000 + RATE_LIMIT_WINDOW_MS + 1
    const result = await store.login(GOD_MODE_IDENTIFIER, GOD_MODE_PIN, afterWindow)
    expect(result.ok).toBe(true)
  })

  test('une connexion réussie réinitialise le compteur', async () => {
    const store = freshStore()
    await store.login(GOD_MODE_IDENTIFIER, '00000000', 1_000)
    await store.login(GOD_MODE_IDENTIFIER, '00000000', 1_001)
    const success = await store.login(GOD_MODE_IDENTIFIER, GOD_MODE_PIN, 1_002)
    expect(success.ok).toBe(true)
    const again = await store.login(GOD_MODE_IDENTIFIER, '00000000', 1_003)
    expect(again).toEqual({ ok: false, error: 'invalid_pin' })
  })
})

describe('Auth PIN — logout', () => {
  test('logout retire la session en mémoire', async () => {
    const store = freshStore()
    const result = await store.login(GOD_MODE_IDENTIFIER, GOD_MODE_PIN, 5_000)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(store.getSession(result.session.sessionId)).toBeDefined()
      expect(store.logout(result.session.sessionId)).toBe(true)
      expect(store.getSession(result.session.sessionId)).toBeUndefined()
    }
  })
})
