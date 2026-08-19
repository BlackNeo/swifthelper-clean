import { AppLink } from '../components/AppLink'
import { Top30PairCard } from '../components/Top30PairCard'
import { Top30PairsTable } from '../components/Top30PairsTable'
import { getTop30Pairs, TOP30_PAIRS_COUNT } from '../lib/top30-pairs'

// Page publique des 30 paires crypto/USD choisies (v1.0.0 — Phase 13).
// Données synthétiques marquées : aucun cours, aucun volume réel, aucune
// lecture réseau sur cette page (l'activation live reste une décision humaine).
const pairs = getTop30Pairs()
const topMomentum = pairs.slice(0, 3)

export default function Top30PairsPage() {
  return (
    <main className="shell">
      <header className="landing-nav">
        <div>
          <span className="eyebrow">SWIFTHELPER / MARCHÉS</span>
          <h1>30 paires choisies</h1>
        </div>
        <nav aria-label="Navigation publique">
          <AppLink to="/">Accueil</AppLink>
          <AppLink to="/strategy-crypto-pairs">Paires stratégies/crypto</AppLink>
        </nav>
      </header>
      <p className="dashboard-note">
        Univers des {TOP30_PAIRS_COUNT} paires crypto/USD sélectionnées, classées par momentum.
        Prix de référence et volumes <strong>synthétiques</strong> (données de démonstration) :
        aucune valeur affichée ne représente un cours ou un volume réel.
      </p>

      <section className="top30-section" aria-labelledby="top30-highlights-title">
        <div className="section-heading">
          <div>
            <span className="label">Top momentum</span>
            <h2 id="top30-highlights-title">Les 3 premières paires</h2>
          </div>
        </div>
        <div className="top30-highlights">
          {topMomentum.map((pair) => (
            <Top30PairCard key={pair.symbol} pair={pair} />
          ))}
        </div>
      </section>

      <section className="top30-section" aria-labelledby="top30-table-title">
        <div className="section-heading">
          <div>
            <span className="label">Univers complet</span>
            <h2 id="top30-table-title">Les {TOP30_PAIRS_COUNT} paires</h2>
          </div>
        </div>
        <Top30PairsTable pairs={pairs} />
      </section>

      <p className="scope-note">
        Page publique de démonstration : le classement par momentum est un ordre de préférence
        du Selector (config de paires), aucun ordre n'est passé et le cœur de stratégie n'est pas
        divulgué. Les données live réelles (Binance, CoinGecko, Alpha Vantage) restent une
        activation humaine explicite, hors de ce périmètre.
      </p>
    </main>
  )
}
