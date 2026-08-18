import { ActiveAssetsPanel } from '../components/ActiveAssetsPanel'
import { AppLink } from '../components/AppLink'
import { ModeIndicator } from '../components/ModeIndicator'
import { PerformancePanel } from '../components/PerformancePanel'
import { StrategiesPanel } from '../components/StrategiesPanel'
import { TradesPanel } from '../components/TradesPanel'
import { createDemoRealtimeSnapshot } from '../lib/realtime'

// Démo publique : reprend le Dashboard temps réel avec des données de démo
// (fixtures synthétiques DEMO-ALPHA/SYN). Niveau « pro » : visuel complet,
// hors détail réservé à God Mode. Aucune valeur réelle, aucun ordre.
const demoSnapshot = createDemoRealtimeSnapshot('pro')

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
        Démonstration visuelle du Dashboard de la machine — données synthétiques marquées
        (source : DEMO-ALPHA/SYN). Aucune valeur affichée ne représente un solde, un résultat
        ou un ordre réel.
      </p>
      <ModeIndicator snapshot={demoSnapshot} />
      <ActiveAssetsPanel snapshot={demoSnapshot} />
      <StrategiesPanel snapshot={demoSnapshot} />
      <TradesPanel snapshot={demoSnapshot} />
      <PerformancePanel performance={demoSnapshot.performance} />
      <p className="read-only-note">
        Cette démo publique ne révèle pas le cœur de stratégie (Sentinel, Selector, Risk, ML) :
        elle illustre uniquement la vue produit. L'accès complet est réservé aux comptes
        authentifiés, et l'exécution réelle reste désactivée en v1.0.0.
      </p>
    </main>
  )
}
