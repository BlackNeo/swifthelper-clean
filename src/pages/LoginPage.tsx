import { useState, type FormEvent } from 'react'
import { useAuth } from '../hooks/useAuth'
import { isValidPin, MAX_ATTEMPTS_PER_WINDOW, RATE_LIMIT_WINDOW_MS, sanitizePinInput } from '../lib/auth'
import { AppLink } from '../components/AppLink'
import { navigate } from '../router'

const errorLabels: Record<string, string> = {
  invalid_pin: 'PIN code incorrect.',
  unknown_user: 'Identifiant inconnu.',
  rate_limited: 'Trop de tentatives. Réessayez dans une minute.',
}

export default function LoginPage() {
  const { login } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!isValidPin(pin)) {
      setError('Le PIN doit contenir exactement 8 chiffres — aucune lettre ni caractère spécial.')
      return
    }

    setSubmitting(true)
    const result = await login(identifier.trim(), pin)
    setSubmitting(false)

    if (!result.ok) {
      setError(errorLabels[result.error] ?? 'Erreur de connexion.')
    } else {
      navigate('/dashboard')
    }
  }

  return (
    <main className="shell auth-shell">
      <section className="auth-card" aria-labelledby="login-title">
        <p className="eyebrow">SWIFTHELPER / ACCÈS SAAS</p>
        <h1 id="login-title">Connexion</h1>
        <p className="intro">
          Accès par identifiant et PIN à 8 chiffres. Aucune donnée réelle, aucun ordre, aucun réseau.
        </p>
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <label>
            Identifiant
            <input
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="nom d'utilisateur"
            />
          </label>
          <label>
            PIN (8 chiffres)
            <input
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              pattern="[0-9]{8}"
              maxLength={8}
              value={pin}
              onChange={(event) => setPin(sanitizePinInput(event.target.value))}
              placeholder="••••••••"
            />
          </label>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Vérification…' : 'Se connecter'}
          </button>
        </form>
        <p className="auth-hint">
          Démo : {MAX_ATTEMPTS_PER_WINDOW} tentatives max par {RATE_LIMIT_WINDOW_MS / 1000}s · session locale en mémoire, sans persistance.
        </p>
        <p className="auth-hint">
          <AppLink to="/">Retour à l'accueil</AppLink>
        </p>
      </section>
    </main>
  )
}
