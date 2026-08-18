import { AppLink } from '../components/AppLink'

export default function TermsPage() {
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
        <p className="eyebrow">CONDITIONS GÉNÉRALES</p>
        <h1>Conditions d'utilisation</h1>
        <p className="intro">Conditions générales d'utilisation du produit.</p>
      </section>

      <section className="scope-note">
        <h2>Objet</h2>
        <p>
          Le service fournit un accès de démonstration à une plateforme d'analyse quantitative :
          tableaux de bord par rôle, métriques masquées et garde-fous.
        </p>
      </section>

      <section className="scope-note">
        <h2>Aucun service financier</h2>
        <p>
          Swift Helper ne passe aucun ordre, ne détient aucun fonds et ne fournit aucun conseil en
          investissement. Les informations affichées sont synthétiques et non exécutoires.
        </p>
      </section>

      <section className="scope-note">
        <h2>Responsabilité</h2>
        <p>
          L'utilisateur reste seul décisionnaire de ses actes. Aucune donnée réelle n'est engagée
          dans cette version.
        </p>
      </section>

      <footer className="landing-footer">
        <span>Swift Helper</span>
        <AppLink to="/privacy">Confidentialité</AppLink>
        <AppLink to="/contact">Contact</AppLink>
      </footer>
    </main>
  )
}
