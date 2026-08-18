import { describe, expect, test } from 'bun:test'

const REQUIRED_ENV_VARS = [
  'NODE_ENV',
  'GOD_MODE_PIN',
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'PRIVATE_API_BINANCE_KEY',
  'PRIVATE_API_BINANCE_SECRET',
  'PRIVATE_API_OKX_KEY',
  'PRIVATE_API_OKX_SECRET',
]

describe('Déploiement — livrables présents', () => {
  test('les fichiers de déploiement existent', async () => {
    for (const path of ['Dockerfile', 'docker-compose.yml', 'scripts/deploy.sh', 'docs/env.md', 'docs/deployment.md']) {
      expect(await Bun.file(path).exists(), path).toBe(true)
    }
  })

  test('deploy.sh applique la politique gelée (--frozen-lockfile)', async () => {
    const script = await Bun.file('scripts/deploy.sh').text()
    expect(script).toContain('bun install --frozen-lockfile')
    expect(script).toContain('bun run build')
  })

  test('Dockerfile est multi-stage et ne garde que dist/', async () => {
    const dockerfile = await Bun.file('Dockerfile').text()
    expect(dockerfile).toContain('FROM oven/bun')
    expect(dockerfile).toContain('bun run build')
    expect(dockerfile).toContain('COPY --from=build /app/dist ./dist')
  })
})

describe('Déploiement — documentation des variables', () => {
  test('docs/env.md documente toutes les variables requises', async () => {
    const envDoc = await Bun.file('docs/env.md').text()
    for (const name of REQUIRED_ENV_VARS) {
      expect(envDoc, name).toContain(name)
    }
  })

  test('aucune valeur de secret n’est documentée (PIN God Mode en clair interdit)', async () => {
    const envDoc = await Bun.file('docs/env.md').text()
    expect(envDoc).not.toContain('26842486')
    expect(envDoc).not.toMatch(/PRIVATE_API_[A-Z_]+\s*=\s*[^`\n]{6,}/)
  })

  test('les clés privées sont marquées « live uniquement » et désactivées', async () => {
    const envDoc = await Bun.file('docs/env.md').text()
    expect(envDoc).toContain('désactivée en v1.0.0')
    expect(envDoc).toContain('executionAllowed')
  })
})
