// Panneau des constantes de marché en temps réel (v1.0.0 — Phase 12).
//
// Branche l'affichage des constantes live (Phase 10, `fetchLivePublicConstants`)
// dans les dashboards, avec la grille d'accès par rôle (`getPublicConstantsForRole`
// + `filterLiveConstantsForRole`). Aucun timer, aucun rafraîchissement automatique :
// récupération unique au montage + bouton « Actualiser » manuel. En mode `demo`
// (page publique /dashboard/demo), aucune lecture réseau : valeurs synthétiques
// déterministes marquées « démo », et aucun ordre, aucune exécution.

import { useEffect, useMemo, useState } from 'react'
import {
  fetchLivePublicConstants,
  filterLiveConstantsForRole,
  getPublicConstantsForRole,
  type LiveConstant,
  type LiveConstantStatus,
  type LiveFetchResult,
} from '../lib/api-public'
import { useAuth } from '../hooks/useAuth'
import { LivePrice } from './LivePrice'
import { LiveVolume } from './LiveVolume'
import { LiveMetrics } from './LiveMetrics'

export type LiveDisplayStatus = LiveConstantStatus | 'loading' | 'demo'
export type LiveDisplayConstant = Omit<LiveConstant, 'status'> & { status: LiveDisplayStatus }

// Rôle fictif de la démo publique (aucune session). Grille « trader » : prix,
// volume et capitalisation visibles, indicateurs techniques réservés aux rôles
// supérieurs — cohérent avec l'accès par rôle des comptes authentifiés.
const DEMO_ROLE = 'trader' as const

// Valeurs synthétiques déterministes de la démo (aucun appel réseau, aucun aléa).
const DEMO_MOCK_VALUES: Record<string, string> = {
  'btc-price': '65 432,10',
  'btc-volume': '12 345,68',
  'btc-market-cap': '1 280 000 000 000',
}

export function LiveConstantsPanel({ demo = false }: { demo?: boolean }) {
  const { session } = useAuth()
  const role = session?.role ?? (demo ? DEMO_ROLE : null)
  const visible = useMemo(() => (role ? getPublicConstantsForRole(role) : []), [role])
  const [live, setLive] = useState<LiveFetchResult | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  // Récupération unique au montage (aucun timer, aucun rafraîchissement auto).
  useEffect(() => {
    if (demo) return
    let cancelled = false
    setRefreshing(true)
    fetchLivePublicConstants()
      .then((result) => {
        if (!cancelled) setLive(result)
      })
      .finally(() => {
        if (!cancelled) setRefreshing(false)
      })
    return () => {
      cancelled = true
    }
  }, [demo])

  function handleRefresh() {
    if (demo || refreshing) return
    setRefreshing(true)
    fetchLivePublicConstants()
      .then(setLive)
      .finally(() => setRefreshing(false))
  }

  const liveById = useMemo(() => {
    if (!live || !role) return new Map<string, LiveConstant>()
    return new Map(filterLiveConstantsForRole(live, role).map((constant) => [constant.id, constant]))
  }, [live, role])

  const displayConstants: LiveDisplayConstant[] = visible.map((constant) => {
    if (demo) {
      return { ...constant, value: DEMO_MOCK_VALUES[constant.id] ?? constant.value, status: 'demo' }
    }
    const liveConstant = liveById.get(constant.id)
    return liveConstant ?? { ...constant, status: 'loading' }
  })

  const price = displayConstants.find((constant) => constant.id === 'btc-price')
  const volume = displayConstants.find((constant) => constant.id === 'btc-volume')
  const metrics = displayConstants.filter(
    (constant) => constant.id !== 'btc-price' && constant.id !== 'btc-volume',
  )

  return (
    <div className="live-panel">
      <div className="live-panel-heading">
        <div>
          <span className="label">API publiques · constantes en direct</span>
          <h3>Constantes de marché</h3>
        </div>
        {!demo && (
          <button className="live-refresh" type="button" onClick={handleRefresh} disabled={refreshing}>
            {refreshing ? 'Chargement…' : 'Actualiser'}
          </button>
        )}
      </div>
      {visible.length === 0 ? (
        <p className="metrics-empty">Aucune constante visible pour ce rôle.</p>
      ) : (
        <div className="live-grid">
          {price && <LivePrice constant={price} />}
          {volume && <LiveVolume constant={volume} />}
          {metrics.length > 0 && <LiveMetrics constants={metrics} />}
        </div>
      )}
      {!demo && live?.rateLimited && (
        <p className="live-note warning">
          Limite d'appels atteinte (10 appels/minute) — réessayez plus tard.
        </p>
      )}
      {!demo && live && !live.rateLimited && (
        <p className="live-note">
          Sources : Binance · CoinGecko · Alpha Vantage — {live.callsMade} appel(s) réseau.
        </p>
      )}
      {demo && (
        <p className="live-note">
          Données synthétiques de démonstration — aucun appel réseau, aucune valeur réelle.
        </p>
      )}
    </div>
  )
}
