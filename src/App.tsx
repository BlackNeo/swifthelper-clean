import { useEffect, useState, type ReactNode } from 'react'
import { controlledDemo } from './data/demo-controls'
import { demoGroups, demoMemberships, demoSessions } from './data/demo-groups'
import { demoObservationRecords } from './data/demo-observations'
import { demoAllocations, demoAuditLog, demoBalances, demoPortfolios, demoSnapshots } from './data/demo-portfolio'
import type { GroupMembership } from './domain/groups'
import { permissions } from './domain/permissions'
import { isControlledDemoSafe } from './domain/demo-controls'
import { validateAuditEvent } from './domain/audit'
import { validateAllocation, validatePortfolio, validatePortfolioSnapshot } from './domain/portfolio'
import { binanceReadonlyProvider } from './providers/binance-readonly'
import {
  canControlReadonlyProvider,
  canViewReadonlyProvider,
  createProviderRegistry,
  disableProvider,
  selectProvider,
} from './providers/registry'
import { okxReadonlyProvider } from './providers/okx-readonly'
import type { ProviderId } from './providers/types'
import { canAccess } from './lib/access-control'
import { analyzeObservations } from './lib/observation-analysis'
import { backendStatus } from './lib/supabase'
import LoginPage from './pages/LoginPage'
import GodModeDashboard from './pages/GodModeDashboard'
import AdminDashboard from './pages/AdminDashboard'
import TraderDashboard from './pages/TraderDashboard'
import ViewerDashboard from './pages/ViewerDashboard'
import SuperAdminDashboard from './pages/SuperAdminDashboard'
import ProDashboard from './pages/ProDashboard'
import StrategiesPage from './pages/StrategiesPage'
import ModesPage from './pages/ModesPage'
import { AppLink } from './components/AppLink'
import { useAuth } from './hooks/useAuth'
import { usePath } from './hooks/usePath'
import { navigate } from './router'
import type { AuthSession } from './lib/auth'
import type { UserRole } from './lib/users'
import LandingPage from './pages/LandingPage'
import AuditPage from './pages/AuditPage'
import LegalPage from './pages/LegalPage'
import TermsPage from './pages/TermsPage'
import PrivacyPage from './pages/PrivacyPage'
import ContactPage from './pages/ContactPage'
import { CookieBanner } from './components/CookieBanner'

const statusCopy = {
  not_configured: {
    label: 'Backend Supabase non configuré',
    description: 'L’application fonctionne sans backend connecté.',
  },
  incomplete: {
    label: 'Configuration Supabase incomplète',
    description: 'Les deux variables Supabase sont nécessaires pour configurer le backend.',
  },
  configured: {
    label: 'Backend Supabase configuré',
    description: 'Le client optionnel est disponible ; aucune donnée métier n’est chargée.',
  },
} as const

const observationAnalysis = analyzeObservations(demoObservationRecords)
const demoPortfolio = demoPortfolios[0]
const demoSnapshot = demoSnapshots[0]
const portfolioValidation = validatePortfolio(demoPortfolio)
const snapshotValidation = validatePortfolioSnapshot(demoSnapshot)
const allocationValidation = demoAllocations.map((allocation) => validateAllocation(allocation))
const visibleAuditLog = canAccess('moderator', 'settings.view', {
  group: demoGroups[0],
})
  ? demoAuditLog
  : []

const initialProviderRegistry = createProviderRegistry({
  okx: okxReadonlyProvider,
  binance: binanceReadonlyProvider,
})

const providerLabels: Record<ProviderId, string> = {
  okx: 'OKX',
  binance: 'Binance',
}

const permissionLabels: Record<string, string> = {
  'group.view': 'Voir le groupe',
  'group.update': 'Modifier le groupe',
  'group.archive': 'Archiver le groupe',
  'group.restore': 'Restaurer le groupe',
  'member.view': 'Voir les membres',
  'member.invite': 'Inviter un membre',
  'member.remove': 'Retirer un membre',
  'role.view': 'Voir les rôles',
  'role.assign': 'Attribuer un rôle',
  'session.view': 'Voir les sessions',
  'session.create': 'Créer une session',
  'session.close': 'Fermer une session',
  'session.block': 'Bloquer une session',
  'settings.view': 'Lire les paramètres',
  'settings.update': 'Modifier les paramètres',
}

function permissionsFor(membership: GroupMembership) {
  const group = demoGroups.find((candidate) => candidate.groupId === membership.groupId)
  if (!group) return []

  return permissions.filter((permission) =>
    canAccess(membership.role, permission, {
      group,
      actorUserId: membership.userId,
    }),
  )
}

function DashboardForRole({ role }: { role: UserRole }) {
  if (role === 'god_mode') return <GodModeDashboard />
  if (role === 'super_admin') return <SuperAdminDashboard />
  if (role === 'admin') return <AdminDashboard />
  if (role === 'pro') return <ProDashboard />
  if (role === 'trader') return <TraderDashboard />
  return <ViewerDashboard />
}

function AuthenticatedShell({ session, logout }: { session: AuthSession; logout: () => void }) {
  const path = usePath()
  const sub = path.startsWith('/dashboard') ? path.slice('/dashboard'.length) || '/' : '/'
  const currentStatus = statusCopy[backendStatus]
  const [demoRunning, setDemoRunning] = useState(true)
  const [providerRegistry, setProviderRegistry] = useState(initialProviderRegistry)
  const demoIsSafe = isControlledDemoSafe(controlledDemo)
  const providerCanView = canViewReadonlyProvider('viewer')
  const providerCanControl = canControlReadonlyProvider('moderator')
  const selectedProviderLabel = providerRegistry.activeProvider
    ? providerLabels[providerRegistry.activeProvider]
    : 'Aucun provider sélectionné'

  function changeProvider(providerId: ProviderId | null) {
    const now = new Date().toISOString()
    setProviderRegistry((current) => {
      const context = {
        actorId: 'user-moderator-demo',
        occurredAt: now,
        groupId: 'group-alpha',
        sessionId: 'session-demo-active',
        eventId: `provider-control-${providerId ?? 'disabled'}-${now}`,
      }
      return providerId === null
        ? disableProvider(current, context)
        : selectProvider(current, providerId, context)
    })
  }

  return (
    <main className="shell">
      <header className="auth-bar">
        <div className="auth-identity">
          <span className="label">Session</span>
          <strong>{session.identifier}</strong>
          <span className="role">{session.role}</span>
        </div>
        <button className="auth-logout" type="button" onClick={logout}>
          Déconnexion
        </button>
      </header>
      <nav className="shell-nav" aria-label="Navigation du tableau de bord">
        <AppLink to="/dashboard" className={sub === '/' ? 'active' : ''}>
          Tableau de bord
        </AppLink>
        {(session.role === 'god_mode' || session.role === 'pro') && (
          <AppLink to="/dashboard/strategies" className={sub === '/strategies' ? 'active' : ''}>
            Stratégies
          </AppLink>
        )}
        {(session.role === 'god_mode' ||
          session.role === 'super_admin' ||
          session.role === 'admin' ||
          session.role === 'pro') && (
          <AppLink to="/dashboard/modes" className={sub === '/modes' ? 'active' : ''}>
            Modes
          </AppLink>
        )}
      </nav>
      {sub === '/strategies' ? (
        <StrategiesPage role={session.role} />
      ) : sub === '/modes' ? (
        <ModesPage role={session.role} />
      ) : (
        <DashboardForRole role={session.role} />
      )}
      <section className="hero">
        <p className="eyebrow">SWIFTHELPER / CLEAN FOUNDATION</p>
        <h1>Une base simple, stable et lisible.</h1>
        <p className="intro">
          Le projet présente maintenant un modèle local de groupes et de sessions fictives.
          Supabase reste optionnel et aucune action financière n’est disponible.
        </p>
        <div className={`status ${backendStatus}`} role="status" aria-live="polite">
          <div className="status-heading">
            <span className="dot" />
            <strong>{currentStatus.label}</strong>
          </div>
          <p>{currentStatus.description}</p>
        </div>
      </section>

      <section className="grid" aria-label="État du projet">
        <article className="card">
          <span className="label">Frontend</span>
          <strong>React + Vite</strong>
          <p>TypeScript strict, build statique et démonstrateur local.</p>
        </article>
        <article className="card">
          <span className="label">Groupes</span>
          <strong>{demoGroups.length} fixtures fictives</strong>
          <p>Rôles propres au groupe, owner unique et archivage réversible.</p>
        </article>
        <article className="card">
          <span className="label">Sessions</span>
          <strong>{demoSessions.length} états locaux</strong>
          <p>Modes demo, test et observe ; les états closed et blocked sont finaux.</p>
        </article>
        <article className="card notice">
          <span className="label">Périmètre</span>
          <strong>Aucune exécution</strong>
          <p>Aucune fonctionnalité métier, provider, God mode ou trading n’est actif.</p>
        </article>
      </section>

      <section className="demo-section" aria-labelledby="groups-title">
        <div className="section-heading">
          <div>
            <span className="label">Démonstrateur local</span>
            <h2 id="groups-title">Groupes et permissions</h2>
          </div>
          <p>Fixtures fictives uniquement · aucune donnée persistée</p>
        </div>
        <div className="group-grid">
          {demoGroups.map((group) => {
            const memberships = demoMemberships.filter(
              (membership) => membership.groupId === group.groupId,
            )

            return (
              <article className={`group-card ${group.status}`} key={group.groupId}>
                <div className="group-card-heading">
                  <div>
                    <h3>{group.name}</h3>
                    <p>{group.description}</p>
                  </div>
                  <span className="badge">{group.status}</span>
                </div>
                <div className="member-list">
                  {memberships.map((membership) => {
                    const grantedPermissions = permissionsFor(membership)
                    return (
                      <div className="member-row" key={membership.membershipId}>
                        <div className="member-heading">
                          <strong>{membership.userId}</strong>
                          <span className="role">{membership.role}</span>
                        </div>
                        <p>
                          {grantedPermissions.length > 0
                            ? grantedPermissions.map((permission) => permissionLabels[permission]).join(' · ')
                            : 'Permissions dépendant d’un contexte cible'}
                        </p>
                      </div>
                    )
                  })}
                </div>
                {group.status === 'archived' && (
                  <p className="read-only-note">Groupe archivé : lecture seule, aucune nouvelle session.</p>
                )}
              </article>
            )
          })}
        </div>
      </section>

      <section className="demo-section" aria-labelledby="sessions-title">
        <div className="section-heading">
          <div>
            <span className="label">Journal local</span>
            <h2 id="sessions-title">Sessions de démonstration</h2>
          </div>
          <p>active → closed ou blocked · aucune session réelle</p>
        </div>
        <div className="session-list">
          {demoSessions.map((session) => (
            <article className={`session-row ${session.status}`} key={session.sessionId}>
              <div>
                <div className="member-heading">
                  <strong>{session.sessionId}</strong>
                  <span className="role">{session.mode}</span>
                </div>
                <p>Créée par {session.createdBy} · groupe {session.groupId}</p>
              </div>
              <div className="session-meta">
                <span className="badge">{session.status}</span>
                {session.blockReason && <small>{session.blockReason}</small>}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="observe-panel" aria-labelledby="observe-title">
        <div className="section-heading">
          <div>
            <span className="label">Outil local</span>
            <h2 id="observe-title">Observation contrôlée</h2>
          </div>
          <span className="observe-state">observe_only</span>
        </div>
        <div className="observe-intro">
          <strong>Machine Learner : observation uniquement</strong>
          <p>Aucune prédiction ni décision financière n’est produite.</p>
        </div>
        <div className="observe-grid" aria-label="Statistiques descriptives des observations">
          <article className="observe-metric">
            <span className="label">Observations fictives</span>
            <strong>{observationAnalysis.summary.total}</strong>
          </article>
          <article className="observe-metric valid">
            <span className="label">Qualité valide</span>
            <strong>{observationAnalysis.summary.valid}</strong>
          </article>
          <article className="observe-metric incomplete">
            <span className="label">Incomplètes</span>
            <strong>{observationAnalysis.summary.incomplete}</strong>
          </article>
          <article className="observe-metric invalid">
            <span className="label">Invalides</span>
            <strong>{observationAnalysis.summary.invalid}</strong>
          </article>
        </div>
        <div className="observe-details">
          <div>
            <span className="label">Dernière observation valide</span>
            <strong>{observationAnalysis.latestObservation?.id ?? 'Aucune'}</strong>
            <p>
              {observationAnalysis.latestObservation
                ? `${observationAnalysis.latestObservation.source} · featureSet ${observationAnalysis.latestObservation.featureSet.version}`
                : 'Aucune observation valide disponible.'}
            </p>
          </div>
          <div>
            <span className="label">Transformation</span>
            <strong>{observationAnalysis.latestObservation?.provenance.transformation ?? 'Aucune'}</strong>
            <p>Provenance locale conservée, sans appel réseau ni persistance métier.</p>
          </div>
        </div>
      </section>

      <section className="demo-control-panel" aria-labelledby="demo-controls-title">
        <div className="section-heading">
          <div>
            <span className="label">Sprint 06</span>
            <h2 id="demo-controls-title">Démonstrateur contrôlé</h2>
          </div>
          <span className={`demo-runtime ${demoRunning ? 'ready' : 'stopped'}`}>
            {demoRunning ? 'demo / ready' : 'demo / stopped'}
          </span>
        </div>
        <div className="demo-control-summary">
          <div>
            <strong>{demoRunning ? 'Démonstrateur actif localement' : 'Démonstrateur arrêté manuellement'}</strong>
            <p>
              Mode <code>demo</code> · données <code>synthetic</code> · persistance <code>local-only</code>
            </p>
          </div>
          <button
            className="stop-demo-button"
            type="button"
            onClick={() => setDemoRunning(false)}
            disabled={!demoRunning}
          >
            {demoRunning ? 'Arrêter le démonstrateur' : 'Démonstrateur arrêté'}
          </button>
        </div>
        <div className="guardrail-list" aria-label="Garde-fous actifs">
          {controlledDemo.guardrails.map((guardrail) => (
            <div className="guardrail-row" key={guardrail.id}>
              <span className="guardrail-check">✓</span>
              <div>
                <strong>{guardrail.label}</strong>
                <p>{guardrail.detail}</p>
              </div>
              <span className="badge">{guardrail.status}</span>
            </div>
          ))}
        </div>
        <div className="inactive-feature-list" aria-label="Fonctionnalités inactives">
          <span className="label">Fonctionnalités inactives</span>
          {controlledDemo.inactiveFeatures.map((feature) => (
            <div className="inactive-feature" key={feature.id}>
              <strong>{feature.label}</strong>
              <span>{feature.status}</span>
              <p>{feature.detail}</p>
            </div>
          ))}
        </div>
        <p className="demo-safety-note">
          Garde-fous locaux vérifiés : {demoIsSafe ? 'conformes' : 'à vérifier'}. Ce démonstrateur ne constitue pas une sécurité de production.
        </p>
      </section>

      <section className="portfolio-panel" aria-labelledby="portfolio-title">
        <div className="section-heading">
          <div>
            <span className="label">Sprint 07 · Données fictives</span>
            <h2 id="portfolio-title">Portefeuille virtuel de démonstration</h2>
          </div>
          <span className="badge">{demoPortfolio.status}</span>
        </div>
        <p className="portfolio-warning">Aucune valeur affichée ne représente un solde réel.</p>
        <p className="portfolio-warning">Aucune donnée de production et aucun ordre ne sont utilisés.</p>
        <div className="portfolio-summary-grid">
          <article className="portfolio-stat">
            <span className="label">Mode</span>
            <strong>{demoPortfolio.mode}</strong>
            <p>Source : {demoPortfolio.source}</p>
          </article>
          <article className="portfolio-stat">
            <span className="label">Valeur virtuelle</span>
            <strong>{demoSnapshot.totalValue.toFixed(2)} {demoSnapshot.currency}</strong>
            <p>Snapshot : {demoSnapshot.capturedAt}</p>
          </article>
          <article className="portfolio-stat">
            <span className="label">Qualité</span>
            <strong>{demoSnapshot.quality}</strong>
            <p>Validation : {snapshotValidation.quality}</p>
          </article>
          <article className="portfolio-stat">
            <span className="label">Provenance</span>
            <strong>{demoSnapshot.provenance.reference}</strong>
            <p>Fixture locale · session {demoSnapshot.provenance.sessionId}</p>
          </article>
        </div>
        <div className="portfolio-columns">
          <div>
            <div className="subsection-heading">
              <h3>Balances synthétiques</h3>
              <span>{portfolioValidation.quality}</span>
            </div>
            <div className="balance-list">
              {demoBalances.map((balance) => (
                <div className="balance-row" key={balance.asset}>
                  <div>
                    <strong>{balance.asset}</strong>
                    <p>{balance.quantity} unités · {balance.source}</p>
                  </div>
                  <span className="quality-pill">{balance.quality}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="subsection-heading">
              <h3>Allocations descriptives</h3>
              <span>{allocationValidation.every(({ quality }) => quality === 'valid') ? 'valid' : 'à vérifier'}</span>
            </div>
            <div className="allocation-list">
              {demoAllocations.map((allocation) => (
                <div className="allocation-row" key={allocation.asset}>
                  <strong>{allocation.asset}</strong>
                  <span>{allocation.percentage}%</span>
                  <p>{allocation.quantity} unités · aucune recommandation</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="audit-panel" aria-labelledby="audit-title">
        <div className="section-heading">
          <div>
            <span className="label">Traçabilité locale</span>
            <h2 id="audit-title">Journal d’audit de démonstration</h2>
          </div>
          <span className="observe-state">append-only local</span>
        </div>
        <p className="audit-warning">Audit local de démonstration — non destiné à la production.</p>
        <div className="audit-list">
          {visibleAuditLog.map((event) => {
            const quality = validateAuditEvent(event).quality
            return (
              <article className="audit-row" key={event.id}>
                <div>
                  <div className="member-heading">
                    <strong>{event.action}</strong>
                    <span className="role">{event.result}</span>
                  </div>
                  <p>{event.entityType} · {event.entityId} · acteur {event.actorId}</p>
                </div>
                <span className={`quality-pill ${quality}`}>{quality}</span>
              </article>
            )
          })}
        </div>
      </section>

      <section className="provider-panel" aria-labelledby="provider-title">
        <div className="section-heading">
          <div>
            <span className="label">Sprint 08 · Candidats documentés</span>
            <h2 id="provider-title">Providers en lecture seule</h2>
          </div>
          <span className="observe-state">demo-readonly</span>
        </div>
        <p className="provider-warning">
          Aucun compte réel connecté. Les providers candidats restent désactivés et ne remplacent jamais le portefeuille démo.
        </p>
        <div className="provider-summary">
          <div>
            <span className="label">Sélection contrôlée</span>
            <strong>{selectedProviderLabel}</strong>
            <p>Un seul candidat peut être sélectionné à la fois pour une observation locale.</p>
          </div>
          <div>
            <span className="label">Visibilité</span>
            <strong>{providerCanView ? 'viewer : lecture autorisée' : 'lecture refusée'}</strong>
            <p>Le moderator contrôle la sélection ; aucun rôle ne peut écrire à distance.</p>
          </div>
        </div>
        <div className="provider-list">
          {(Object.entries(providerRegistry.providers) as [ProviderId, (typeof providerRegistry.providers)[ProviderId]][]).map(
            ([providerId]) => {
              const isSelected = providerRegistry.activeProvider === providerId
              return (
                <article className="provider-row" key={providerId}>
                  <div>
                    <div className="member-heading">
                      <strong>{providerLabels[providerId]}</strong>
                      <span className="role">provider candidat</span>
                    </div>
                    <p>Statut : disabled · source : demo · aucune URL distante ni appel réseau.</p>
                  </div>
                  <div className="provider-actions">
                    <button
                      className="provider-button"
                      type="button"
                      disabled={!providerCanControl || isSelected}
                      onClick={() => changeProvider(providerId)}
                    >
                      {isSelected ? 'Sélectionné' : 'Sélectionner démo'}
                    </button>
                    {isSelected && (
                      <button className="provider-button secondary" type="button" onClick={() => changeProvider(null)}>
                        Désactiver
                      </button>
                    )}
                  </div>
                </article>
              )
            },
          )}
        </div>
        <p className="provider-safety-note">
          Lecture seule uniquement : aucune méthode d’ordre, de dépôt, de retrait, de transfert ou de trading n’existe dans ce contrat.
        </p>
        <div className="provider-audit-list" aria-label="Audit local des providers">
          <div className="subsection-heading">
            <h3>Audit provider append-only</h3>
            <span>{providerRegistry.audit.length} événement(s)</span>
          </div>
          {providerRegistry.audit.length === 0 ? (
            <p className="provider-empty">Aucune sélection provider enregistrée dans cette session locale.</p>
          ) : (
            providerRegistry.audit.map((event) => (
              <div className="provider-audit-row" key={event.id}>
                <strong>{event.action}</strong>
                <span>{event.providerId}</span>
                <small>{event.result} · {event.mode}</small>
              </div>
            ))
          )}
        </div>
      </section>

      <p className="scope-note">
        Aucune fonctionnalité métier n’est active dans cette version. Le contrôle d’accès local,
        l’observation, le portefeuille, le démonstrateur et les providers candidats restent préparatoires et ne constituent pas une sécurité backend de production.
      </p>
    </main>
  )
}

function Redirect({ to }: { to: string }) {
  useEffect(() => {
    navigate(to)
  }, [to])

  return null
}

function App() {
  const { session, logout } = useAuth()
  const path = usePath()

  if (path === '/login') {
    return session ? (
      <Redirect to="/dashboard" />
    ) : (
      <>
        <LoginPage />
        <CookieBanner />
      </>
    )
  }

  if (path.startsWith('/dashboard')) {
    return session ? <AuthenticatedShell session={session} logout={logout} /> : <LoginPage />
  }

  let page: ReactNode
  switch (path) {
    case '/audit':
      page = <AuditPage />
      break
    case '/legal':
      page = <LegalPage />
      break
    case '/terms':
      page = <TermsPage />
      break
    case '/privacy':
      page = <PrivacyPage />
      break
    case '/contact':
      page = <ContactPage />
      break
    default:
      page = <LandingPage />
  }

  return (
    <>
      <CookieBanner />
      {page}
    </>
  )
}

export default App
