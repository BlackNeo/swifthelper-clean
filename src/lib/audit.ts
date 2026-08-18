// Données de la page d'audit — pur et déterministe, sans réseau ni secret.
//
// Les statuts reflètent l'état factuel du dépôt : reproductibilité et scans
// locaux vérifiés, licences/CVE non attestables localement (audit réseau
// requis), pentest non réalisé.

export type ReportStatus = 'done' | 'pending' | 'in-progress' | 'not-run'

export type AuditReport = {
  id: string
  label: string
  scope: string
  status: ReportStatus
  note: string
}

export const complianceStatus = 'audit en cours'

export const auditReports: readonly AuditReport[] = [
  {
    id: 'determinism',
    label: 'Déterminisme unitaire',
    scope: 'Sentinel / Selector / Risk',
    status: 'done',
    note: 'Tests de propriété ajoutés au Sprint 18.',
  },
  {
    id: 'build',
    label: 'Reproductibilité du build',
    scope: 'dist/',
    status: 'done',
    note: 'Byte-stable localement (Sprint 19).',
  },
  {
    id: 'secrets',
    label: 'Scan anti-secrets',
    scope: 'src/',
    status: 'done',
    note: 'rc-guardrails, aucun secret détecté.',
  },
  {
    id: 'network',
    label: 'Scan réseau',
    scope: 'src/',
    status: 'done',
    note: 'Aucun appel réseau détecté.',
  },
  {
    id: 'licenses',
    label: 'Licences des dépendances',
    scope: '8 dépendances directes',
    status: 'pending',
    note: 'Non attestable localement (bun.lock sans champ license).',
  },
  {
    id: 'cve',
    label: 'Vulnérabilités (CVE)',
    scope: 'dépendances',
    status: 'pending',
    note: 'Audit réseau requis (non autorisé).',
  },
]

export const securityReports: readonly AuditReport[] = [
  {
    id: 'sast',
    label: 'Analyse statique (SAST)',
    scope: 'src/',
    status: 'done',
    note: 'rc-guardrails + TypeScript strict.',
  },
  {
    id: 'pentest',
    label: 'Pentest applicatif',
    scope: 'application',
    status: 'not-run',
    note: 'Non réalisé.',
  },
]
