// Authentification par PIN — logique pure, sans horloge ni aléa ni réseau.
//
// L'horloge (`nowMs`) est injectée par l'appelant afin que cette logique reste
// déterministe et testable ; seule la couche React fournit l'heure réelle via
// `new Date().getTime()` (aucune horloge directe, aucun timer).
//
// Le hachage utilise Web Crypto SHA-256 (API globale du navigateur et de Bun),
// aucune dépendance ajoutée. Ce n'est pas bcrypt/argon2 : ces bibliothèques ne
// sont pas installées et leur ajout est interdit sans accord explicite. Pour
// un PIN à 8 chiffres, la défense opérationnelle principale est le rate
// limiting ci-dessous — ce module reste un socle de démonstration local.

import { findUser, type UserRole } from './users'

export const AUTH_PIN_SALT = 'swifthelper-clean:auth:v1'

export type AuthSession = {
  sessionId: string
  identifier: string
  role: UserRole
  issuedAt: number
}

export type LoginError = 'unknown_user' | 'invalid_pin' | 'rate_limited'

export type LoginResult =
  | { ok: true; session: AuthSession }
  | { ok: false; error: LoginError }

export const MAX_ATTEMPTS_PER_WINDOW = 5
export const RATE_LIMIT_WINDOW_MS = 60_000

// ---------------------------------------------------------------------------
// Champ de connexion « number only » (v1.0.0 — Phase 14)
// ---------------------------------------------------------------------------

// Le PIN d'authentification est exactement 8 chiffres : aucune lettre, aucun
// caractère spécial. Regex unique, partagée entre la validation UI et la
// validation côté logique (source de vérité unique).
export const PIN_PATTERN = /^\d{8}$/

export function isValidPin(pin: string): boolean {
  return PIN_PATTERN.test(pin)
}

// Nettoyage « number only » : ne conserve que les chiffres, au plus 8. Utilisé
// par le champ de connexion (frappe, collage) ; pure et déterministe.
export function sanitizePinInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 8)
}

export async function hashPin(pin: string): Promise<string> {
  const input = `${AUTH_PIN_SALT}:${pin}`
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export type AuthStore = {
  login: (identifier: string, pin: string, nowMs: number) => Promise<LoginResult>
  logout: (sessionId: string) => boolean
  getSession: (sessionId: string) => AuthSession | undefined
}

export function createAuthStore(): AuthStore {
  // État en mémoire uniquement : aucune persistance, réinitialisé au rechargement.
  const attempts = new Map<string, number[]>()
  const sessions = new Map<string, AuthSession>()

  async function login(identifier: string, pin: string, nowMs: number): Promise<LoginResult> {
    const user = findUser(identifier)
    if (!user) {
      return { ok: false, error: 'unknown_user' }
    }

    // Validation côté logique (fail-closed) : un PIN malformé (pas exactement
    // 8 chiffres) est refusé sans aucune comparaison de hachage.
    if (!isValidPin(pin)) {
      return { ok: false, error: 'invalid_pin' }
    }

    const recent = (attempts.get(identifier) ?? []).filter(
      (at) => nowMs - at < RATE_LIMIT_WINDOW_MS,
    )

    if (recent.length >= MAX_ATTEMPTS_PER_WINDOW) {
      return { ok: false, error: 'rate_limited' }
    }

    const actual = await hashPin(pin)
    if (actual !== user.pinHash) {
      attempts.set(identifier, [...recent, nowMs])
      return { ok: false, error: 'invalid_pin' }
    }

    attempts.delete(identifier)
    const sessionId = `session-${identifier}-${nowMs}`
    const session: AuthSession = { sessionId, identifier, role: user.role, issuedAt: nowMs }
    sessions.set(sessionId, session)
    return { ok: true, session }
  }

  function logout(sessionId: string): boolean {
    return sessions.delete(sessionId)
  }

  function getSession(sessionId: string): AuthSession | undefined {
    return sessions.get(sessionId)
  }

  return { login, logout, getSession }
}

// Instance partagée utilisée par la couche React.
export const authStore = createAuthStore()
