import { ActiveOrdersPanel } from '../components/ActiveOrdersPanel'
import { AppLink } from '../components/AppLink'
import { LiveConstantsPanel } from '../components/LiveConstantsPanel'
import { DemoAssetsPanel } from '../components/DemoAssetsPanel'
import { DemoModeIndicator } from '../components/DemoModeIndicator'
import { DemoPerformancePanel } from '../components/DemoPerformancePanel'
import { DemoStrategiesPanel } from '../components/DemoStrategiesPanel'
import { DemoTradesPanel } from '../components/DemoTradesPanel'
import { createDemoSnapshot } from '../lib/demo'

// Démo publique : Dashboard de démo avec données mocks (fixtures synthétiques
// DEMO-ALPHA/SYN). Mode « conseil » par défaut. Aucune valeur réelle, aucun
// ordre, aucune exécution.
const demoSnapshot = createDemoSnapshot('advice')

export default function DemoDashboard() {
  return (
    <main className="shell">
      <header className="landing-nav">
        <div>
          <span className="eyebrow">SWIFTHELPER / DÉMO</span>
          <h1>Dashboard temps réel</h1>
        </div>
        <nav aria-label="Navigation de la démo">
          <AppLink to="/">Accueil</AppLink>
          <AppLink to="/login">Se connecter</AppLink>
        </nav>
      </header>
      <p className="dashboard-note">
        Démonstration visuelle du Dashboard de la machine — données mocks marquées
        (source : DEMO-ALPHA/SYN). Aucune valeur affichée ne représente un solde, un résultat
        ou un ordre réel.
      </p>
      <DemoModeIndicator snapshot={demoSnapshot} />
      <LiveConstantsPanel demo />
      <ActiveOrdersPanel />
      <DemoAssetsPanel snapshot={demoSnapshot} />
      <DemoStrategiesPanel snapshot={demoSnapshot} />
      <DemoTradesPanel snapshot={demoSnapshot} />
      <DemoPerformancePanel performance={demoSnapshot.performance} />
      <p className="read-only-note">
        Cette démo publique ne révèle pas le cœur de stratégie (Sentinel, Selector, Risk, ML) :
        elle illustre uniquement la vue produit. L'accès complet est réservé aux comptes
        authentifiés, et l'exécution réelle reste désactivée en v1.0.0.
      </p>
    </main>
  )
}
