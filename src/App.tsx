import { useEffect, type ReactNode } from 'react'
import LoginPage from './pages/LoginPage'
import GodModeDashboard from './pages/GodModeDashboard'
import AdminDashboard from './pages/AdminDashboard'
import TraderDashboard from './pages/TraderDashboard'
import ViewerDashboard from './pages/ViewerDashboard'
import SuperAdminDashboard from './pages/SuperAdminDashboard'
import ProDashboard from './pages/ProDashboard'
import StrategiesPage from './pages/StrategiesPage'
import ModesPage from './pages/ModesPage'
import RealtimeDashboard from './pages/RealtimeDashboard'
import StatsPage from './pages/StatsPage'
import DemoDashboard from './pages/DemoDashboard'
import TestSessionsPage from './pages/TestSessionsPage'
import { StatsMenu } from './components/StatsMenu'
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
import Top30PairsPage from './pages/Top30PairsPage'
import StrategyCryptoPairsPage from './pages/StrategyCryptoPairsPage'
import { CookieBanner } from './components/CookieBanner'

function DashboardForRole({ role }: { role: UserRole }) {
  if (role === 'god_mode') return <GodModeDashboard />
  if (role === 'super_admin') return <SuperAdminDashboard />
  if (role === 'admin') return <AdminDashboard />
  if (role === 'pro') return <ProDashboard />
  if (role === 'trader') return <TraderDashboard />
  return <ViewerDashboard />
}

// Shell authentifié : barre de session + navigation + page active. Les
// anciennes sections de démonstration des Sprints (groupes, sessions,
// observation, démonstrateur, portefeuille, audit, providers) ont été retirées
// en v1.0.0 (Phase 10 ter) : le Dashboard est désormais épuré.
function AuthenticatedShell({ session, logout }: { session: AuthSession; logout: () => void }) {
  const path = usePath()
  const sub = path.startsWith('/dashboard') ? path.slice('/dashboard'.length) || '/' : '/'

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
        <AppLink to="/dashboard/realtime" className={sub === '/realtime' ? 'active' : ''}>
          Temps réel
        </AppLink>
        <StatsMenu role={session.role} sub={sub} />
        {session.role === 'god_mode' && (
          <AppLink to="/dashboard/test-sessions" className={sub === '/test-sessions' ? 'active' : ''}>
            Sessions de test
          </AppLink>
        )}
      </nav>
      {sub === '/strategies' ? (
        <StrategiesPage role={session.role} />
      ) : sub === '/modes' ? (
        <ModesPage role={session.role} />
      ) : sub === '/realtime' ? (
        <RealtimeDashboard role={session.role} />
      ) : sub === '/stats' ? (
        <StatsPage role={session.role} />
      ) : sub === '/test-sessions' ? (
        <TestSessionsPage role={session.role} />
      ) : (
        <DashboardForRole role={session.role} />
      )}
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
    case '/top-30-pairs':
      page = <Top30PairsPage />
      break
    case '/strategy-crypto-pairs':
      page = <StrategyCryptoPairsPage />
      break
    case '/demo':
      page = <DemoDashboard />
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
