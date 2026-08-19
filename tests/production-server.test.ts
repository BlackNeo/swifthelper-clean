// v1.0.0 — Correctif production : chaîne Docker/Compose réellement servie par
// un serveur de production (server.ts, Bun natif, zéro dépendance).
//
// Deux niveaux de test, tous deux locaux et déterministes (aucun réseau
// externe) :
//  1. cohérence statique : le Dockerfile ne référence ni `bun run preview` ni
//     `bun run dev`, copie server.ts et l'exécute en CMD ; le Compose fixe le
//     port 4173 ; aucun secret (JWT_SECRET/PIN_SALT/PIN en clair) dans les
//     livrables de déploiement ;
//  2. test HTTP réel : `createAppServer` démarre un vrai socket local sur un
//     port éphémère, sert index.html et les assets, applique le fallback SPA,
//     rejette les traversées de répertoire et renvoie 404 sans index.html.

import { describe, expect, test, beforeAll, afterAll } from 'bun:test'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAppServer } from '../server'

const DEPLOY_FILES = ['Dockerfile', 'docker-compose.yml', 'server.ts', '.env.example']

// ---------------------------------------------------------------------------
// 1. Cohérence statique de la chaîne de production
// ---------------------------------------------------------------------------

describe('Correctif production — chaîne Docker/Compose', () => {
  test('server.ts existe à la racine et est le serveur de production', async () => {
    const source = await Bun.file('server.ts').text()
    expect(source).toContain('Bun.serve')
    expect(source).toContain('index.html')
    expect(source).toContain('0.0.0.0')
    expect(source).toContain('process.env.PORT')
  })

  test('le Dockerfile n’utilise ni bun run preview ni bun run dev, et exécute server.ts', async () => {
    const dockerfile = await Bun.file('Dockerfile').text()
    expect(dockerfile).toContain('FROM oven/bun')
    expect(dockerfile).toContain('bun run build')
    expect(dockerfile).toContain('COPY --from=build /app/dist ./dist')
    expect(dockerfile).toContain('COPY server.ts ./')
    expect(dockerfile).toContain('CMD ["bun", "server.ts"]')
    // La commande runtime ne doit être ni preview ni dev (les commentaires du
    // fichier peuvent légitimement les mentionner comme interdits).
    expect(dockerfile).not.toMatch(/CMD\s+\["bun",\s*"run",\s*"(preview|dev)"/)
    expect(dockerfile).not.toMatch(/CMD\s+\["bun",\s*"vite"/)
  })

  test('le Compose fixe le port 4173 et ne référence pas preview', async () => {
    const compose = await Bun.file('docker-compose.yml').text()
    expect(compose).toContain('PORT: "4173"')
    expect(compose).toContain('4173')
    expect(compose).toContain('wget')
    // Aucune commande override au niveau Compose : le CMD du Dockerfile gouverne.
    expect(compose).not.toMatch(/^\s*command:/)
    expect(compose).not.toMatch(/^\s*entrypoint:/)
  })

  test('le serveur est exempt de réseau sortant, de timers et d’aléa', async () => {
    const source = await Bun.file('server.ts').text()
    expect(source).not.toMatch(/https?:\/\//)
    expect(source).not.toMatch(/\b(setInterval|setTimeout|cron)\b/)
    expect(source).not.toMatch(/\bMath\.random\b/)
    expect(source).not.toMatch(/\bDate\.now\b/)
  })

  test('aucun secret dans les livrables de déploiement (ni PIN en clair, ni JWT_SECRET/PIN_SALT)', async () => {
    for (const file of DEPLOY_FILES) {
      const content = await Bun.file(file).text()
      expect(content, file).not.toContain('26842486')
      expect(content, file).not.toMatch(/JWT_SECRET\s*[:=]/)
      expect(content, file).not.toMatch(/PIN_SALT\s*[:=]/)
    }
  })

  test('la documentation de déploiement décrit server.ts et la procédure Dokploy', async () => {
    const doc = await Bun.file('docs/deployment.md').text()
    expect(doc).toContain('server.ts')
    expect(doc).toContain('4173')
    expect(doc).toContain('Compose Path')
    expect(doc).toContain('Start Command')
    expect(doc).toContain('bun server.ts')
  })
})

// ---------------------------------------------------------------------------
// 2. Test HTTP réel sur le serveur de production (socket local)
// ---------------------------------------------------------------------------

const MARKER = '<div id="root">swifthelper-production-test</div>'
const ASSET = 'window.__SWIFTHELPER_TEST__ = true'

let distDir: string
let server: ReturnType<typeof createAppServer>
let baseUrl: string

beforeAll(async () => {
  distDir = mkdtempSync(join(tmpdir(), 'swifthelper-dist-'))
  mkdirSync(join(distDir, 'assets'), { recursive: true })
  writeFileSync(join(distDir, 'index.html'), MARKER)
  writeFileSync(join(distDir, 'assets', 'app.js'), ASSET)
  server = createAppServer({ port: 0, hostname: '127.0.0.1', distDir })
  baseUrl = `http://127.0.0.1:${server.port}`
})

afterAll(() => {
  server.stop(true)
  rmSync(distDir, { recursive: true, force: true })
})

describe('Correctif production — serveur statique (HTTP réel)', () => {
  test('le serveur écoute sur un port éphémère valide', () => {
    expect(typeof server.port).toBe('number')
    expect(server.port).toBeGreaterThan(0)
  })

  test('GET / → 200 avec index.html (content-type HTML)', async () => {
    const res = await fetch(`${baseUrl}/`)
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('swifthelper-production-test')
    expect(res.headers.get('content-type')).toContain('text/html')
  })

  test('fallback SPA : /dashboard/test-sessions et /demo → 200 avec index.html', async () => {
    for (const path of ['/demo', '/dashboard/test-sessions', '/top-30-pairs']) {
      const res = await fetch(`${baseUrl}${path}`)
      expect(res.status, path).toBe(200)
      expect(await res.text(), path).toBe(MARKER)
    }
  })

  test('assets servis : GET /assets/app.js → 200 avec le contenu exact', async () => {
    const res = await fetch(`${baseUrl}/assets/app.js`)
    expect(res.status).toBe(200)
    expect(await res.text()).toBe(ASSET)
  })

  test('anti-traversal : /..%2F..%2Fetc%2Fpasswd → 403', async () => {
    const res = await fetch(`${baseUrl}/..%2F..%2Fetc%2Fpasswd`)
    expect(res.status).toBe(403)
  })

  test('404 lorsque index.html est absent du répertoire servi', async () => {
    const emptyDir = mkdtempSync(join(tmpdir(), 'swifthelper-empty-'))
    const empty = createAppServer({ port: 0, hostname: '127.0.0.1', distDir: emptyDir })
    try {
      const res = await fetch(`http://127.0.0.1:${empty.port}/`)
      expect(res.status).toBe(404)
    } finally {
      empty.stop(true)
      rmSync(emptyDir, { recursive: true, force: true })
    }
  })

  test('les en-têtes de sécurité sont présents', async () => {
    const res = await fetch(`${baseUrl}/`)
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(res.headers.get('x-frame-options')).toBe('DENY')
  })
})
