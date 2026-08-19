import { AppLink } from '../components/AppLink'
import { StrategyCryptoPairCard } from '../components/StrategyCryptoPairCard'
import { StrategyCryptoPairsTable } from '../components/StrategyCryptoPairsTable'
import {
  getStrategyCryptoPairs,
  STRATEGY_CRYPTO_PAIRS_COUNT,
} from '../lib/strategy-crypto-pairs'

// Page publique de l'ensemble des paires stratégies/crypto (v1.0.0 — Phase 13).
// 8 actifs × 2 stratégies = 16 paires, avec KPI. Données synthétiques marquées :
// aucune donnée réelle, aucune lecture réseau sur cette page.
const pairs = getStrategyCryptoPairs()

export default function StrategyCryptoPairsPage() {
  return (
    <main className="shell">
      <header className="landing-nav">
        <div>
          <span className="eyebrow">SWIFTHELPER / STRATÉGIES</span>
          <h1>Paires stratégies/crypto</h1>
        </div>
        <nav aria-label="Navigation publique">
          <AppLink to="/">Accueil</AppLink>
          <AppLink to="/top-30-pairs">30 paires choisies</AppLink>
        </nav>
      </header>
      <p className="dashboard-note">
        Ensemble des {STRATEGY_CRYPTO_PAIRS_COUNT} paires stratégies/crypto (8 actifs × 2 stratégies
        adaptées) avec leurs KPI : risque par trade, fenêtre de lookback et trades parallèles.
        Données <strong>synthétiques</strong> de démonstration — aucune valeur réelle, aucun ordre.
      </p>

      <section className="top30-section" aria-labelledby="scp-cards-title">
        <div className="section-heading">
          <div>
            <span className="label">Cartes</span>
            <h2 id="scp-cards-title">Les {STRATEGY_CRYPTO_PAIRS_COUNT} paires stratégies/crypto</h2>
          </div>
        </div>
        <div className="scp-grid">
          {pairs.map((pair) => (
            <StrategyCryptoPairCard key={`${pair.asset}-${pair.strategy}`} pair={pair} />
          ))}
        </div>
      </section>

      <section className="top30-section" aria-labelledby="scp-table-title">
        <div className="section-heading">
          <div>
            <span className="label">Tableau</span>
            <h2 id="scp-table-title">Détail des KPI</h2>
          </div>
        </div>
        <StrategyCryptoPairsTable pairs={pairs} />
      </section>

      <p className="scope-note">
        Page publique de démonstration : la sélection des actifs et des stratégies reste une
        configuration documentaire (gouvernance Sprint 17). Aucune exécution, aucun ordre,
        `executionAllowed` reste `false`.
      </p>
    </main>
  )
}
