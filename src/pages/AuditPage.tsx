import { AppLink } from '../components/AppLink'
import { auditReports, complianceStatus, securityReports } from '../lib/audit'

export default function AuditPage() {
  return (
    <main className="shell">
      <header className="landing-nav">
        <span className="eyebrow">Swift Helper</span>
        <nav>
          <AppLink to="/">Accueil</AppLink>
          <AppLink to="/login">Se connecter</AppLink>
        </nav>
      </header>

      <section className="hero">
        <p className="eyebrow">AUDIT & SÉCURITÉ</p>
        <h1>Transparence et conformité</h1>
        <p className="intro">
          Rapports d'audit et de sécurité, avec leurs limites factuelles. Aucune donnée réelle ni aucun secret n'est exposé.
        </p>
        <div className="status not_configured" role="status" aria-live="polite">
          <div className="status-heading">
            <span className="dot" />
            <strong>Statut : {complianceStatus}</strong>
          </div>
        </div>
      </section>

      <section className="demo-section" aria-labelledby="audit-reports-title">
        <div className="section-heading">
          <div>
            <span className="label">Rapports d'audit</span>
            <h2 id="audit-reports-title">Audits</h2>
          </div>
        </div>
        <div className="audit-list">
          {auditReports.map((report) => (
            <article className="audit-row" key={report.id}>
              <div>
                <div className="member-heading">
                  <strong>{report.label}</strong>
                  <span className="role">{report.scope}</span>
                </div>
                <p>{report.note}</p>
              </div>
              <span className={`report-pill ${report.status}`}>{report.status}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="demo-section" aria-labelledby="security-reports-title">
        <div className="section-heading">
          <div>
            <span className="label">Rapports de sécurité</span>
            <h2 id="security-reports-title">Sécurité</h2>
          </div>
        </div>
        <div className="audit-list">
          {securityReports.map((report) => (
            <article className="audit-row" key={report.id}>
              <div>
                <div className="member-heading">
                  <strong>{report.label}</strong>
                  <span className="role">{report.scope}</span>
                </div>
                <p>{report.note}</p>
              </div>
              <span className={`report-pill ${report.status}`}>{report.status}</span>
            </article>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <span>Swift Helper — audit public</span>
        <AppLink to="/">Accueil</AppLink>
        <AppLink to="/login">Connexion</AppLink>
      </footer>
    </main>
  )
}
