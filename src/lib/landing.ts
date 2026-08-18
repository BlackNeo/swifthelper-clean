// Données de la landing page — pur et déterministe, sans réseau ni URL.
//
// La documentation publique ne révèle jamais le cœur de stratégie : les
// éléments exposés ici décrivent des propriétés générales (déterminisme,
// garde-fous, paper-trading, reproductibilité).

export type LandingFeature = {
  id: string
  title: string
  description: string
}

export const landingFeatures: readonly LandingFeature[] = [
  {
    id: 'determinism',
    title: 'Déterminisme',
    description: 'Mêmes entrées, mêmes sorties : les modules d’analyse, de sélection et de risque sont couverts par des tests de propriété.',
  },
  {
    id: 'guardrails',
    title: 'Garde-fous',
    description: 'Kill-switch actif, Risk/veto souverains, exécution désactivée par défaut.',
  },
  {
    id: 'paper',
    title: 'Paper-trading',
    description: 'Simulation locale sans ordre réel, sans broker, sans réseau.',
  },
  {
    id: 'repro',
    title: 'Reproductibilité',
    description: 'Build byte-stable localement, dépendances verrouillées et politique formalisée.',
  },
]

export type PricingTier = {
  id: string
  name: string
  price: string
  features: readonly string[]
}

export const pricingTiers: readonly PricingTier[] = [
  {
    id: 'free',
    name: 'Gratuit',
    price: '0 €',
    features: ['Accès Viewer', 'Métriques minimales', 'Pas de go/no-go'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '49 €/mois',
    features: ['Accès Trader', 'Métriques limitées', 'Pas de go/no-go'],
  },
  {
    id: 'group',
    name: 'Groupe / Entreprise',
    price: 'Sur devis',
    features: [
      'Accès Admin',
      'Métriques partielles',
      'Go/No-Go',
      'Multi-utilisateurs',
      'RBAC avancé',
      'Audit',
      'Support dédié',
    ],
  },
]
