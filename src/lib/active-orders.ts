// Encart des ordres en cours — données de test/démo (v1.0.0 — Phase 13).
//
// Données synthétiques, déterministes et marquées (`synthetic: true`) : aucun
// ordre réel, aucune exécution (`executionAllowed: false`). Plafond global de
// la machine : 3 ordres maximum (MACHINE_MAX_ORDERS). Les niveaux SL/TP sont
// cohérents avec le Risk Engine (entrée × (1 − 2 %) / × (1 + 4 %)).
// Aucun réseau, aucune horloge, aucun aléa.

import { MACHINE_MAX_ORDERS } from './machine'

export const ACTIVE_ORDERS_MAX = MACHINE_MAX_ORDERS

export type ActiveOrderStatus = 'open' | 'pending' | 'closed'

export type ActiveOrder = {
  id: string
  asset: string
  strategy: string
  status: ActiveOrderStatus
  side: 'long' | 'short'
  entryPrice: string
  currentPrice: string
  sl: string
  tp: string
  pnl: number
  synthetic: true
}

export const activeOrders: readonly ActiveOrder[] = [
  {
    id: 'ORD-DEMO-001',
    asset: 'BTC/USDT',
    strategy: 'trend-following',
    status: 'open',
    side: 'long',
    entryPrice: '100,00',
    currentPrice: '102,50',
    sl: '98,00', // entrée × (1 − 2 %)
    tp: '104,00', // entrée × (1 + 4 %)
    pnl: 24.5,
    synthetic: true,
  },
  {
    id: 'ORD-DEMO-002',
    asset: 'ETH/USDT',
    strategy: 'breakout',
    status: 'pending',
    side: 'long',
    entryPrice: '—',
    currentPrice: '—',
    sl: '—',
    tp: '—',
    pnl: 0,
    synthetic: true,
  },
  {
    id: 'ORD-DEMO-003',
    asset: 'SOL/USDT',
    strategy: 'momentum',
    status: 'closed',
    side: 'short',
    entryPrice: '150,00',
    currentPrice: '148,20',
    sl: '153,00',
    tp: '144,00',
    pnl: 12.1,
    synthetic: true,
  },
]

export function getActiveOrders(): readonly ActiveOrder[] {
  return activeOrders
}

// Le nombre d'ordres en cours ne dépasse jamais le plafond global (3).
export function canOpenMoreOrders(current: number, max: number = ACTIVE_ORDERS_MAX): boolean {
  return current >= 0 && current < max
}

export function activeOrdersAreValid(): boolean {
  const statuses = new Set(activeOrders.map((order) => order.status))
  const sides = new Set(activeOrders.map((order) => order.side))
  const validStatuses = new Set<ActiveOrderStatus>(['open', 'pending', 'closed'])
  const validSides = new Set<string>(['long', 'short'])
  return (
    activeOrders.length <= ACTIVE_ORDERS_MAX &&
    [...statuses].every((status) => validStatuses.has(status)) &&
    [...sides].every((side) => validSides.has(side)) &&
    activeOrders.every((order) => order.synthetic)
  )
}
