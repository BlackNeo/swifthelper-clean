import { describe, expect, test } from 'bun:test'
import { auditReports, complianceStatus, securityReports } from '../src/lib/audit'

describe('Page d’audit — données', () => {
  test('statut de conformité factuel', () => {
    expect(complianceStatus).toBe('audit en cours')
  })

  test('les audits vérifiés localement sont done', () => {
    const done = auditReports.filter((report) => report.status === 'done').map((report) => report.id)
    expect(done).toEqual(['determinism', 'build', 'secrets', 'network'])
  })

  test('licences et CVE restent en attente (audit réseau requis)', () => {
    const pending = auditReports.filter((report) => report.status === 'pending').map((report) => report.id)
    expect(pending).toEqual(['licenses', 'cve'])
  })

  test('le pentest applicatif n’est pas réalisé', () => {
    const pentest = securityReports.find((report) => report.id === 'pentest')
    expect(pentest?.status).toBe('not-run')
  })

  test('les données restent immuables à la lecture', () => {
    const before = JSON.stringify({ auditReports, securityReports })
    auditReports.map((report) => report.label)
    securityReports.map((report) => report.label)
    expect(JSON.stringify({ auditReports, securityReports })).toBe(before)
  })
})
