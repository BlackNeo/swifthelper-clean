import { backendStatus } from './lib/supabase'

const statusCopy = {
  not_configured: {
    label: 'Backend Supabase non configuré',
    description: 'L’application fonctionne sans backend connecté.',
  },
  incomplete: {
    label: 'Configuration Supabase incomplète',
    description: 'Les deux variables Supabase sont nécessaires pour configurer le backend.',
  },
  configured: {
    label: 'Backend Supabase configuré',
    description: 'Le client optionnel est disponible ; aucune donnée métier n’est chargée.',
  },
} as const

function App() {
  const currentStatus = statusCopy[backendStatus]

  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">SWIFTHELPER / CLEAN FOUNDATION</p>
        <h1>Une base simple, stable et lisible.</h1>
        <p className="intro">
          Le projet repart sur une architecture minimale. Le Front est prêt pour
          Freebuff et Supabase sera connecté séparément, sans secret dans Git.
        </p>
        <div className={`status ${backendStatus}`} role="status" aria-live="polite">
          <div className="status-heading">
            <span className="dot" />
            <strong>{currentStatus.label}</strong>
          </div>
          <p>{currentStatus.description}</p>
        </div>
      </section>

      <section className="grid" aria-label="État du projet">
        <article className="card">
          <span className="label">Frontend</span>
          <strong>React + Vite</strong>
          <p>TypeScript strict, build statique et déploiement Freebuff.</p>
        </article>
        <article className="card">
          <span className="label">Backend</span>
          <strong>Supabase</strong>
          <p>Connexion optionnelle, activée uniquement par variables d’environnement.</p>
        </article>
        <article className="card">
          <span className="label">Sécurité</span>
          <strong>Aucun secret commité</strong>
          <p>Les clés restent dans la configuration d’environnement de Freebuff.</p>
        </article>
        <article className="card notice">
          <span className="label">Périmètre</span>
          <strong>Fondation uniquement</strong>
          <p>Aucune fonctionnalité métier n’est active dans cette version.</p>
        </article>
      </section>
    </main>
  )
}

export default App
