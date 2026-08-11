import { supabase } from './lib/supabase'

function App() {
  const backendReady = Boolean(supabase)

  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">SWIFTHELPER / CLEAN FOUNDATION</p>
        <h1>Une base simple, stable et lisible.</h1>
        <p className="intro">
          Le projet repart sur une architecture minimale. Le Front est prêt pour
          Freebuff et Supabase sera connecté séparément, sans secret dans Git.
        </p>
        <div className={`status ${backendReady ? 'ready' : 'pending'}`}>
          <span className="dot" />
          {backendReady ? 'Supabase configuré' : 'Backend Supabase non configuré'}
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
      </section>
    </main>
  )
}

export default App
