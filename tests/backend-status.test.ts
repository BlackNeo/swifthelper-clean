// Sprint 15 — Phase 3 : tests de robustesse du statut backend.
// getBackendStatus est une fonction pure : local, déterministe, sans écriture,
// sans réseau et sans horloge. Le retour n'est jamais une valeur d'entrée.

import { describe, expect, test } from 'bun:test'
import { getBackendStatus } from '../src/lib/backend-status'

const STATUSES = ['not_configured', 'incomplete', 'configured'] as const

describe('Statut backend Supabase — états purs', () => {
  test('aucune variable → not_configured', () => {
    expect(getBackendStatus({})).toBe('not_configured')
    expect(getBackendStatus({ url: undefined, anonKey: undefined })).toBe('not_configured')
  })

  test('URL absente, clé présente → incomplete', () => {
    expect(getBackendStatus({ anonKey: 'anon-key-demo' })).toBe('incomplete')
  })

  test('clé absente, URL présente → incomplete', () => {
    expect(getBackendStatus({ url: 'https://demo.supabase.co' })).toBe('incomplete')
  })

  test('URL non parsable → incomplete', () => {
    expect(getBackendStatus({ url: 'not-a-url', anonKey: 'anon-key-demo' })).toBe('incomplete')
  })

  test('URL HTTP (non HTTPS) → incomplete', () => {
    expect(
      getBackendStatus({ url: 'http://demo.supabase.co', anonKey: 'anon-key-demo' }),
    ).toBe('incomplete')
  })

  test('https sans hostname → incomplete', () => {
    expect(getBackendStatus({ url: 'https://', anonKey: 'anon-key-demo' })).toBe('incomplete')
  })

  test('URL valide HTTPS + clé → configured', () => {
    expect(
      getBackendStatus({ url: 'https://demo.supabase.co', anonKey: 'anon-key-demo' }),
    ).toBe('configured')
  })

  test('espaces autour de l’URL → trimés, configured', () => {
    expect(
      getBackendStatus({ url: '  https://demo.supabase.co  ', anonKey: 'anon-key-demo' }),
    ).toBe('configured')
  })

  test('clé vide ou espaces → incomplete', () => {
    expect(getBackendStatus({ url: 'https://demo.supabase.co', anonKey: '' })).toBe('incomplete')
    expect(getBackendStatus({ url: 'https://demo.supabase.co', anonKey: '   ' })).toBe('incomplete')
  })

  test('le retour est exclusivement un statut, jamais une URL ni une clé', () => {
    const secretUrl = 'https://project-ref.supabase.co'
    const secretKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.secret-anon-key-value'
    const result = getBackendStatus({ url: secretUrl, anonKey: secretKey })

    // La sortie ne contient jamais la valeur d'entrée.
    expect(result).toBe('configured')
    expect(String(result)).not.toContain('supabase')
    expect(String(result)).not.toContain(secretKey)
    expect(String(result)).not.toContain('eyJ')

    // Le retour appartient exclusivement à l'union des trois statuts.
    expect(STATUSES).toContain(result)
  })
})
