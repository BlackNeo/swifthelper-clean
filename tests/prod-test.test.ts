import { describe, expect, test } from 'bun:test'

const REQUIRED_SECTIONS = [
  '## Prérequis',
  '## Variables d\'environnement',
  '## Build',
  '## Déploiement',
  '## Démarrage',
  '## Garde-fous de la prod de test',
  '## Surveillance',
  '## Rollback',
]

describe('Prod de test — documentation présente et complète', () => {
  test('docs/prod-test.md existe', async () => {
    expect(await Bun.file('docs/prod-test.md').exists()).toBe(true)
  })

  test('toutes les sections requises sont présentes', async () => {
    const doc = await Bun.file('docs/prod-test.md').text()
    for (const section of REQUIRED_SECTIONS) {
      expect(doc, section).toContain(section)
    }
  })

  test("garde-fous documentés : pas de live, pas d'ordres réels, exécution interdite", async () => {
    const doc = await Bun.file('docs/prod-test.md').text()
    expect(doc).toContain('Pas de live')
    expect(doc).toContain('aucun ordre réel')
    expect(doc).toContain('executionAllowed: false')
    expect(doc).toContain('killSwitchActive: true')
    expect(doc).toContain('riskVetoSovereign: true')
    expect(doc).toContain('Aucun réseau sortant')
  })

  test('aucune valeur de secret ni PIN en clair', async () => {
    const doc = await Bun.file('docs/prod-test.md').text()
    expect(doc).not.toContain('26842486')
    expect(doc).not.toMatch(/PRIVATE_API_[A-Z_]+\s*=\s*[^`\n]{6,}/)
  })

  test('le guide référence les livrables de déploiement existants', async () => {
    const doc = await Bun.file('docs/prod-test.md').text()
    expect(doc).toContain('docs/deployment.md')
    expect(doc).toContain('docs/env.md')
    expect(doc).toContain('scripts/deploy.sh')
    expect(doc).toContain('Dockerfile')
    expect(doc).toContain('docker-compose.yml')
    expect(doc).toContain('--frozen-lockfile')
  })

  test('le périmètre borné est explicitement déclaré (aucun déploiement réel)', async () => {
    const doc = await Bun.file('docs/prod-test.md').text()
    expect(doc).toContain('Périmètre borné')
    expect(doc).toContain('Aucun déploiement réel')
  })
})
