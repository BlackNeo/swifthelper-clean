import { AppLink } from '../components/AppLink'

export default function PrivacyPage() {
  return (
    <main className="shell">
      <header className="landing-nav">
        <span className="eyebrow">Swift Helper</span>
        <nav>
          <AppLink to="/">Accueil</AppLink>
          <AppLink to="/legal">Mentions légales</AppLink>
        </nav>
      </header>

      <section className="hero">
        <p className="eyebrow">CONFIDENTIALITÉ</p>
        <h1>Politique de confidentialité</h1>
        <p className="intro">Traitement des données et cookies.</p>
      </section>

      <section className="scope-note">
        <h2>Données traitées</h2>
        <p>
          Cette version de démonstration ne collecte ni ne persiste aucune donnée personnelle :
          les sessions sont en mémoire et aucune donnée n'est transmise à un tiers.
        </p>
      </section>

      <section className="scope-note">
        <h2>Cookies</h2>
        <p>
          Cookies nécessaires (session) et, avec accord, cookies statistiques et marketing.
          Le consentement est stocké localement et peut être modifié.
        </p>
      </section>

      <section className="scope-note">
        <h2>Droits</h2>
        <p>
          Accès, rectification et suppression des données. Pour toute demande, voir la page contact.
        </p>
      </section>

      <footer className="landing-footer">
        <span>Swift Helper</span>
        <AppLink to="/terms">CGU</AppLink>
        <AppLink to="/contact">Contact</AppLink>
      </footer>
    </main>
  )
}
