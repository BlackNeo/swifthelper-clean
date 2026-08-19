// v1.0.0 — Phase 14 : champ de connexion « number only ».
//
// Tests locaux et déterministes (aucun réseau, aucune horloge réelle) :
//  1. `sanitizePinInput` : le champ ne conserve que les chiffres (8 max) ;
//  2. `isValidPin` : validation 8 chiffres, sans lettre ni caractère spécial ;
//  3. garde serveur (`createAuthStore().login`) : PIN malformé refusé en
//     fail-closed avant toute comparaison de hachage ;
//  4. sécurité : PIN jamais stocké en clair (hachage SHA-256, `users` ne porte
//     que `pinHash`) et branchement UI de la page de connexion.

import { describe, expect, test } from 'bun:test'
import {
  createAuthStore,
  hashPin,
  isValidPin,
  sanitizePinInput,
} from '../src/lib/auth'

describe('Champ de connexion — nettoyage number only', () => {
  test('les lettres et caractères spéciaux sont retirés', () => {
    expect(sanitizePinInput('a1b2c3d4')).toBe('1234')
    expect(sanitizePinInput('12-34.56')).toBe('123456')
    expect(sanitizePinInput('PIN:26842486!')).toBe('26842486')
  })

  test('au plus 8 chiffres (frappe, collage)', () => {
    expect(sanitizePinInput('1234567890')).toBe('12345678')
    expect(sanitizePinInput('12345678')).toBe('12345678')
  })

  test('champ vide ou sans chiffre → chaîne vide', () => {
    expect(sanitizePinInput('')).toBe('')
    expect(sanitizePinInput('abc')).toBe('')
  })

  test('déterministe : deux appels identiques donnent le même résultat', () => {
    expect(sanitizePinInput('a1b2c3d4')).toBe(sanitizePinInput('a1b2c3d4'))
  })
})

describe('Champ de connexion — validation 8 chiffres', () => {
  test('un PIN de 8 chiffres est valide', () => {
    expect(isValidPin('26842486')).toBe(true)
    expect(isValidPin('00000000')).toBe(true)
  })

  test('7 ou 9 chiffres sont refusés', () => {
    expect(isValidPin('1234567')).toBe(false)
    expect(isValidPin('123456789')).toBe(false)
  })

  test('les lettres et caractères spéciaux sont refusés', () => {
    expect(isValidPin('1234567a')).toBe(false)
    expect(isValidPin('12-34567')).toBe(false)
    expect(isValidPin('abcdefgh')).toBe(false)
    expect(isValidPin('')).toBe(false)
  })
})

describe('Champ de connexion — validation côté logique (fail-closed)', () => {
  test('un PIN malformé est refusé sans session (7 ou 9 chiffres)', async () => {
    const store = createAuthStore()
    expect(await store.login('zsd', '1234567', 1_000)).toEqual({ ok: false, error: 'invalid_pin' })
    expect(await store.login('zsd', '123456789', 1_000)).toEqual({ ok: false, error: 'invalid_pin' })
  })

  test('un PIN avec des lettres est refusé (aucune comparaison de hachage)', async () => {
    const store = createAuthStore()
    expect(await store.login('zsd', '1234567a', 1_000)).toEqual({ ok: false, error: 'invalid_pin' })
  })

  test('un identifiant inconnu prime sur le format du PIN (unknown_user)', async () => {
    const store = createAuthStore()
    expect(await store.login('inconnu', '123', 1_000)).toEqual({ ok: false, error: 'unknown_user' })
  })

  test('un PIN valide correct reste accepté (comportement inchangé)', async () => {
    const store = createAuthStore()
    const result = await store.login('zsd', '26842486', 1_000)
    expect(result.ok).toBe(true)
  })
})

describe('Champ de connexion — sécurité', () => {
  test('le PIN n’est jamais stocké en clair : hachage SHA-256 salé, déterministe', async () => {
    const first = await hashPin('26842486')
    const second = await hashPin('26842486')
    expect(first).toBe(second)
    expect(first).toMatch(/^[0-9a-f]{64}$/)
    expect(first).not.toBe('26842486')
  })

  test('le registre des utilisateurs ne contient que des hachages (jamais de PIN)', async () => {
    const users = await Bun.file('src/lib/users.ts').text()
    expect(users).toContain('pinHash')
    expect(users).not.toMatch(/pin:\s*['"]\d{8}['"]/)
    expect(users).not.toMatch(/['"]\d{8}['"]\s*,\s*$/) // aucune valeur PIN à 8 chiffres en clair
  })
})

describe('Champ de connexion — branchement UI (LoginPage)', () => {
  test('le champ PIN est number only, validé par les helpers partagés', async () => {
    const page = await Bun.file('src/pages/LoginPage.tsx').text()
    expect(page).toContain('inputMode="numeric"')
    expect(page).toContain('pattern="[0-9]{8}"')
    expect(page).toContain('maxLength={8}')
    expect(page).toContain('sanitizePinInput')
    expect(page).toContain('isValidPin')
    expect(page).toContain('aucune lettre ni caractère spécial')
  })

  test('aucun appel réseau, URL, timer ni aléa ajouté', async () => {
    for (const file of ['src/pages/LoginPage.tsx', 'src/lib/auth.ts']) {
      const source = await Bun.file(file).text()
      expect(source, file).not.toMatch(/\bfetch\s*\(/)
      expect(source, file).not.toMatch(/\b(setInterval|setTimeout|cron)\b/)
      expect(source, file).not.toMatch(/\bMath\.random\b/)
      expect(source, file).not.toMatch(/\bDate\.now\b/)
    }
  })
})
