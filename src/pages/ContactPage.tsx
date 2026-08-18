import { AppLink } from '../components/AppLink'

export default function ContactPage() {
  return (
    <main className="shell">
      <header className="landing-nav">
        <span className="eyebrow">Swift Helper</span>
        <nav>
          <AppLink to="/">Accueil</AppLink>
          <AppLink to="/audit">Audit & sécurité</AppLink>
        </nav>
      </header>

      <section className="hero">
        <p className="eyebrow">CONTACT</p>
        <h1>Contact & support</h1>
        <p className="intro">Support produit et demandes liées aux données.</p>
      </section>

      <section className="scope-note">
        <h2>Support</h2>
        <p>
          Support dédié réservé aux offres Groupe / Entreprise. Pour les autres offres, la
          documentation publique reste la première référence.
        </p>
      </section>

      <section className="scope-note">
        <h2>Demandes de confidentialité</h2>
        <p>
          Pour tout droit d'accès, de rectification ou de suppression, contactez l'équipe via la
          page <AppLink to="/privacy">confidentialité</AppLink>.
        </p>
      </section>

      <footer className="landing-footer">
        <span>Swift Helper</span>
        <AppLink to="/legal">Mentions légales</AppLink>
        <AppLink to="/terms">CGU</AppLink>
      </footer>
    </main>
  )
}
