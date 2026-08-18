import { useCallback, useState } from 'react'
import { buildConsent, type ConsentChoice, type CookieConsent } from '../lib/cookies'

const STORAGE_KEY = 'swifthelper-cookie-consent'

function readStoredConsent(): CookieConsent | null {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsent>
    if (typeof parsed.necessary === 'boolean') {
      return {
        necessary: true,
        statistics: parsed.statistics === true,
        marketing: parsed.marketing === true,
      }
    }
  } catch {
    return null
  }

  return null
}

export function useCookieConsent() {
  const [consent, setConsent] = useState<CookieConsent | null>(readStoredConsent)

  const decide = useCallback((choice: ConsentChoice) => {
    const next = buildConsent(choice)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    }
    setConsent(next)
  }, [])

  return { consent, decide }
}
