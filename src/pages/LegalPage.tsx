import { AppLink } from '../components/AppLink'

export default function LegalPage() {
  return (
    <main className="shell">
      <header className="landing-nav">
        <span className="eyebrow">Swift Helper</span>
        <nav>
          <AppLink to="/">Accueil</AppLink>
          <AppLink to="/contact">Contact</AppLink>
        </nav>
      </header>

      <section className="hero">
        <p className="eyebrow">MENTIONS LÉGALES</p>
        <h1>Mentions légales</h1>
        <p className="intro">Informations légales du produit Swift Helper.</p>
      </section>

      <section className="scope-note">
        <h2>Éditeur</h2>
        <p>
          Swift Helper — produit SaaS quant en cours de développement. Ce document est un modèle
          à compléter par l'entité éditrice réelle avant toute mise en production.
        </p>
      </section>

      <section className="scope-note">
        <h2>Hébergement et responsable de publication</h2>
        <p>
          À renseigner lors de la publication officielle. Aucune donnée réelle n'est hébergée dans
          cette version de démonstration.
        </p>
      </section>

      <section className="scope-note">
        <h2>Avertissement</h2>
        <p>
          Aucune exécution réelle : pas d'ordre, pas de broker, pas de réseau, pas de conseil en
          investissement. Toute décision reste de la responsabilité de l'utilisateur.
        </p>
      </section>

      <footer className="landing-footer">
        <span>Swift Helper</span>
        <AppLink to="/privacy">Confidentialité</AppLink>
        <AppLink to="/terms">CGU</AppLink>
      </footer>
    </main>
  )
}
