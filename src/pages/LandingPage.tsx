import { AppLink } from '../components/AppLink'
import { landingFeatures, pricingTiers } from '../lib/landing'

export default function LandingPage() {
  return (
    <main className="shell">
      <header className="landing-nav">
        <span className="eyebrow">Swift Helper</span>
        <nav>
          <AppLink to="/top-30-pairs">30 paires</AppLink>
          <AppLink to="/strategy-crypto-pairs">Paires stratégies</AppLink>
          <AppLink to="/login">Se connecter</AppLink>
          <AppLink to="/audit">Audit & sécurité</AppLink>
        </nav>
      </header>

      <section className="hero">
        <p className="eyebrow">SAAS QUANT / SWIFT HELPER</p>
        <h1>Une plateforme quant auditable, sans exécution réelle.</h1>
        <p className="intro">
          Fondations propres pour un futur produit SaaS : accès par PIN, rôles, métriques masquées
          et cœur de stratégie protégé. Aucun ordre, aucun broker, aucun réseau.
        </p>
        <div className="landing-cta">
          <AppLink className="landing-button primary" to="/login">
            Accéder à la plateforme
          </AppLink>
          <AppLink className="landing-button secondary" to="/audit">
            Voir l'audit
          </AppLink>
        </div>
      </section>

      <section className="demo-section" aria-labelledby="features-title">
        <div className="section-heading">
          <div>
            <span className="label">Fonctionnalités</span>
            <h2 id="features-title">Fondations propres et contrôlées</h2>
          </div>
        </div>
        <div className="grid">
          {landingFeatures.map((feature) => (
            <article className="card" key={feature.id}>
              <span className="label">{feature.id}</span>
              <strong>{feature.title}</strong>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="demo-section" aria-labelledby="pricing-title">
        <div className="section-heading">
          <div>
            <span className="label">Tarifs</span>
            <h2 id="pricing-title">Pricing</h2>
          </div>
        </div>
        <div className="pricing-grid">
          {pricingTiers.map((tier) => (
            <article className="pricing-card" key={tier.id}>
              <span className="label">{tier.name}</span>
              <strong className="pricing-price">{tier.price}</strong>
              <ul>
                {tier.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="demo-section" aria-labelledby="docs-title">
        <div className="section-heading">
          <div>
            <span className="label">Documentation publique</span>
            <h2 id="docs-title">Ressources</h2>
          </div>
        </div>
        <ul className="doc-list">
          <li>
            <AppLink to="/audit">Audit & sécurité</AppLink>
          </li>
          <li>docs/auth.md — authentification par PIN</li>
          <li>docs/roles.md — rôles et permissions</li>
        </ul>
        <p className="scope-note">
          Documentation publique uniquement : aucun détail du moteur de stratégie n'est divulgué.
        </p>
      </section>

      <footer className="landing-footer">
        <span>Swift Helper — fondation SaaS quant</span>
        <nav className="footer-links">
          <AppLink to="/legal">Mentions légales</AppLink>
          <AppLink to="/terms">CGU</AppLink>
          <AppLink to="/privacy">Confidentialité</AppLink>
          <AppLink to="/contact">Contact</AppLink>
          <AppLink to="/audit">Audit</AppLink>
        </nav>
        <AppLink to="/login">Connexion</AppLink>
      </footer>
    </main>
  )
}
