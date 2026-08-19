// Encart des ordres en cours (v1.0.0 — Phase 13).
//
// Affiche les ordres en cours à partir de `src/lib/active-orders.ts` (données
// de test/démo, marquées synthétiques). Aucun ordre réel, aucune exécution :
// `executionAllowed` reste `false` et le plafond global est de 3 ordres.
// Présentation pure, sans réseau, sans timer, sans aléa.

import { ACTIVE_ORDERS_MAX, activeOrders, canOpenMoreOrders } from '../lib/active-orders'
import { MACHINE_MAX_ORDERS } from '../lib/machine'

const STATUS_LABELS: Record<string, string> = {
  open: 'ouvert',
  pending: 'en attente',
  closed: 'fermé',
}

export function ActiveOrdersPanel() {
  const openCount = activeOrders.filter((order) => order.status === 'open').length

  return (
    <div className="active-orders-panel">
      <div className="live-panel-heading">
        <div>
          <span className="label">Ordres en cours</span>
          <h3>Encart des ordres</h3>
        </div>
        <span className="observe-state">
          {activeOrders.length}/{MACHINE_MAX_ORDERS} ordres
        </span>
      </div>
      <div className="active-orders-list" aria-label="Ordres en cours">
        {activeOrders.map((order) => (
          <div className="active-order-row" key={order.id}>
            <div className="active-order-main">
              <strong>{order.asset}</strong>
              <span className={`order-status order-status-${order.status}`}>
                {STATUS_LABELS[order.status]}
              </span>
              <small>{order.strategy} · {order.side}</small>
            </div>
            <div className="active-order-prices">
              <span>entrée {order.entryPrice}</span>
              <span>cours {order.currentPrice}</span>
              <span>SL {order.sl} · TP {order.tp}</span>
            </div>
            <span className="active-order-pnl">{order.pnl > 0 ? '+' : ''}{order.pnl.toFixed(1)}</span>
          </div>
        ))}
      </div>
      <p className="live-note">
        Données de test/démo (synthétiques) — aucun ordre réel. Capacité de lancement :
        {canOpenMoreOrders(openCount, ACTIVE_ORDERS_MAX) ? ' oui' : ' non'} ({ACTIVE_ORDERS_MAX} ordres max,
        plafond global de la machine).
      </p>
    </div>
  )
}
