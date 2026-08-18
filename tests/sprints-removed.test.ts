import { describe, expect, test } from 'bun:test'

// Marqueurs des anciennes sections de démonstration des Sprints qui étaient
// rendues en bas de CHAQUE vue dashboard (src/App.tsx, AuthenticatedShell).
const REMOVED_SPRINT_SECTIONS = [
  'CLEAN FOUNDATION', // hero hérité
  'Groupes et permissions',
  'Sessions de démonstration',
  'Observation contrôlée',
  'Démonstrateur contrôlé',
  'Portefeuille virtuel',
  'audit de démonstration',
  'Providers en lecture seule',
  'Sprint 06',
  'Sprint 07',
  'Sprint 08',
]

describe('Suppression des anciens éléments des Sprints (Phase 10 ter)', () => {
  test('le shell dashboard ne rend plus les sections des Sprints', async () => {
    const app = await Bun.file('src/App.tsx').text()
    for (const marker of REMOVED_SPRINT_SECTIONS) {
      expect(app, marker).not.toContain(marker)
    }
  })

  test('le shell épuré conserve la navigation et le routage des pages produit', async () => {
    const app = await Bun.file('src/App.tsx').text()
    expect(app).toContain('shell-nav')
    expect(app).toContain('Déconnexion')
    expect(app).toContain('Tableau de bord')
    expect(app).toContain('/dashboard/realtime')
    expect(app).toContain("sub === '/stats'")
    expect(app).toContain("sub === '/test-sessions'")
    expect(app).toContain('DashboardForRole')
  })

  test('aucun import de fixtures de démonstration des Sprints dans App.tsx', async () => {
    const app = await Bun.file('src/App.tsx').text()
    for (const fixture of [
      'demo-groups',
      'demo-observations',
      'demo-portfolio',
      'demo-controls',
      'providers/registry',
      'binance-readonly',
      'okx-readonly',
    ]) {
      expect(app, fixture).not.toContain(fixture)
    }
  })
})
