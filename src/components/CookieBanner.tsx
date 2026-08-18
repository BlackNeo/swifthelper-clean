import { useCookieConsent } from '../hooks/useCookieConsent'
import { AppLink } from './AppLink'

export function CookieBanner() {
  const { consent, decide } = useCookieConsent()

  if (consent) {
    return null
  }

  return (
    <div className="cookie-banner" role="dialog" aria-label="Consentement aux cookies">
      <div className="cookie-content">
        <strong>Cookies et confidentialité</strong>
        <p>
          Cookies nécessaires (session et authentification) activés. Les cookies statistiques et
          marketing ne sont activés qu'avec votre accord.
        </p>
      </div>
      <div className="cookie-actions">
        <AppLink to="/privacy" className="cookie-link">
          Politique de confidentialité
        </AppLink>
        <button className="cookie-button secondary" type="button" onClick={() => decide('necessary')}>
          Refuser
        </button>
        <button className="cookie-button primary" type="button" onClick={() => decide('all')}>
          Tout accepter
        </button>
      </div>
    </div>
  )
}
