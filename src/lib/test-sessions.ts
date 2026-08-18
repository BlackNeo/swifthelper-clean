// Sessions de test grandeur nature — contrat pur, déterministe, sans réseau.
//
// Une session de test :
//   - tourne en mode full-control (le moteur « passerait » lui-même ses
//     ordres) mais UNIQUEMENT en simulation : aucun ordre réel ;
//   - utilise les « vraies données » des API publiques documentées (Binance,
//     CoinGecko, Alpha Vantage) — en v1.0.0 ces fournisseurs restent un
//     contrat `disabled`, aucune lecture distante ;
//   - n'atteint jamais le réseau privé (broker, comptes clients).
//
// Invariants dans tous les états : `executionAllowed: false`,
// `killSwitchActive: true`, `riskVetoSovereign: true`, `paperTradingOnly:
// true`, `privateNetwork: false`. Aucune horloge, aucun aléa : les identifiants
// de session sont séquentiels (fournis par l'appelant).

import { MACHINE_MAX_ORDERS } from './machine'
import { emergencyStopContract } from './machine'
import { getPublicApiStatus, publicApiProviders, type PublicApiProvider, type PublicApiStatus } from './api-public'
import type { UserRole } from './users'

export type TestSessionStatus =
  | 'created'
  | 'running'
  | 'paused'
  | 'stopped'
  | 'emergency_stopped'

export type TestSessionMetrics = {
  pnl: number
  drawdownPct: number
  winRatePct: number | null
  tradesCount: number
  // `synthetic` : valeurs de démonstration uniquement (aucune donnée réelle).
  synthetic: boolean
}

export type TestSession = {
  id: string
  status: TestSessionStatus
  mode: 'full_control'
  dataSources: readonly PublicApiProvider[]
  apiStatus: PublicApiStatus
  paperTradingOnly: true
  executionAllowed: false
  killSwitchActive: true
  riskVetoSovereign: true
  privateNetwork: false
  maxParallelTrades: number
  metrics: TestSessionMetrics
  // Arrêt d'urgence : contrat déclaré, désactivé en v1.0.0 (aucune position
  // réelle à terminer, aucun rapport généré).
  emergencyStop: {
    positionsTerminated: false
    reportsAvailable: false
    reportsEndpoint: string
  }
  note: string
}

// Les sessions de test sont réservées à God Mode (sessions de test contrôlées).
export function canManageTestSessions(role: UserRole): boolean {
  return role === 'god_mode'
}

export type TestSessionResult =
  | { ok: true; session: TestSession }
  | { ok: false; session: TestSession; error: string }

const contractMetrics: TestSessionMetrics = {
  pnl: 0,
  drawdownPct: 0,
  winRatePct: null,
  tradesCount: 0,
  synthetic: false,
}

// Création d'une session : `sequence` est un compteur fourni par l'appelant
// (déterministe, pas d'horloge). Les sources de données sont les trois API
// publiques documentées, en statut `disabled` (contrat, aucune lecture).
export function createTestSession(sequence: number): TestSession {
  return {
    id: `TEST-${String(sequence).padStart(3, '0')}`,
    status: 'created',
    mode: 'full_control',
    dataSources: [...publicApiProviders],
    apiStatus: getPublicApiStatus(),
    paperTradingOnly: true,
    executionAllowed: false,
    killSwitchActive: true,
    riskVetoSovereign: true,
    privateNetwork: false,
    maxParallelTrades: MACHINE_MAX_ORDERS,
    metrics: contractMetrics,
    emergencyStop: {
      positionsTerminated: emergencyStopContract.terminatesPositions,
      reportsAvailable: emergencyStopContract.reportsAvailable,
      reportsEndpoint: emergencyStopContract.reportsEndpoint,
    },
    note: 'Session de test : full-control simulé, données publiques en contrat, aucun ordre réel.',
  }
}

function guard(
  session: TestSession,
  role: UserRole,
  expected: readonly TestSessionStatus[],
  error: string,
): TestSessionResult {
  if (!canManageTestSessions(role)) {
    return { ok: false, session, error: 'forbidden' }
  }
  if (!expected.includes(session.status)) {
    return { ok: false, session, error }
  }
  return { ok: true, session }
}

// « Endpoints » POST /dashboard/test-sessions/* (God Mode uniquement),
// exprimés en fonctions pures locales : aucune exécution, aucun réseau.

export function startTestSession(session: TestSession, role: UserRole): TestSessionResult {
  const result = guard(session, role, ['created'], 'Seule une session créée peut démarrer.')
  if (!result.ok) return result
  return {
    ok: true,
    session: { ...session, status: 'running', note: 'Session en cours : full-control simulé, aucune exécution réelle.' },
  }
}

export function pauseTestSession(session: TestSession, role: UserRole): TestSessionResult {
  const result = guard(session, role, ['running'], 'Seule une session en cours peut être mise en pause.')
  if (!result.ok) return result
  return { ok: true, session: { ...session, status: 'paused', note: 'Session en pause : aucune sélection, aucun ordre.' } }
}

export function resumeTestSession(session: TestSession, role: UserRole): TestSessionResult {
  const result = guard(session, role, ['paused'], 'Seule une session en pause peut reprendre.')
  if (!result.ok) return result
  return { ok: true, session: { ...session, status: 'running', note: 'Session reprise : full-control simulé, aucune exécution réelle.' } }
}

export function stopTestSession(session: TestSession, role: UserRole): TestSessionResult {
  const result = guard(session, role, ['running', 'paused'], 'Seule une session en cours ou en pause peut être arrêtée.')
  if (!result.ok) return result
  return { ok: true, session: { ...session, status: 'stopped', note: 'Session arrêtée : aucun ordre passé.' } }
}

// Arrêt d'urgence : déclenché par God Mode, terminal. En v1.0.0, aucune
// position réelle n'existe : le contrat de terminaison et de rapports reste
// désactivé (voir `emergencyStopContract`).
export function emergencyStopTestSession(session: TestSession, role: UserRole): TestSessionResult {
  const result = guard(session, role, ['created', 'running', 'paused'], 'Une session arrêtée est terminale.')
  if (!result.ok) return result
  return {
    ok: true,
    session: {
      ...session,
      status: 'emergency_stopped',
      note: 'Arrêt d’urgence : positions terminées (contrat), rapport /reports/emergency (contrat). Aucune exécution réelle en v1.0.0.',
    },
  }
}

// Métriques de surveillance d'une session de test. En v1.0.0, aucune donnée
// réelle : le rapport reste un contrat (zéros). Les valeurs synthétiques ne
// sont fournies que par les fixtures de démonstration (hors lib).
export function getSessionMetrics(session: TestSession): TestSessionMetrics {
  return session.metrics
}
