// server.ts — Serveur de production statique (SwiftHelper-clean, v1.0.0).
//
// Zéro dépendance : uniquement les API natives de Bun (Bun.serve, Bun.file).
// Aucun package.json requis dans l'image runtime, aucun node_modules, aucun
// `bun run preview`, aucun `bun run dev`. Sert les artefacts de `dist/`
// (build Vite) avec fallback SPA : le routeur de l'application est côté
// client (pathname + history.pushState, voir src/router.ts), donc toute route
// inconnue reçoit `index.html`.
//
// Garanties :
//   - aucun appel réseau sortant, aucun timer, aucun aléa, aucune horloge ;
//   - aucune valeur d'environnement loggée (aucun secret dans les logs) ;
//   - port : variable d'environnement PORT (défaut 4173), hôte 0.0.0.0.
//
// Usage :
//   bun server.ts              # production (Dockerfile : CMD ["bun", "server.ts"])
//   createAppServer(...)       # exporté pour le test HTTP local (bun test)

export type StaticServerOptions = {
  port?: number
  hostname?: string
  distDir?: string
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
} as const

export function createAppServer(options: StaticServerOptions = {}) {
  // `port: 0` = port éphémère (tests HTTP) ; en production PORT (défaut 4173).
  const rawPort = options.port ?? Number(process.env.PORT ?? 4173)
  const port = Number.isFinite(rawPort) && rawPort >= 0 ? rawPort : 4173
  const hostname = options.hostname ?? '0.0.0.0'
  const distDir = options.distDir ?? `${import.meta.dir}/dist`

  const server = Bun.serve({
    port,
    hostname,
    async fetch(request) {
      let pathname: string
      try {
        pathname = decodeURIComponent(new URL(request.url).pathname)
      } catch {
        return new Response('Bad request', { status: 400, headers: SECURITY_HEADERS })
      }

      // Garde anti-traversal : aucun chemin ne doit sortir de dist/.
      if (pathname.includes('..')) {
        return new Response('Forbidden', { status: 403, headers: SECURITY_HEADERS })
      }

      if (pathname === '/') pathname = '/index.html'

      const file = Bun.file(`${distDir}${pathname}`)
      if (await file.exists()) {
        return new Response(file, { headers: SECURITY_HEADERS })
      }

      // Fallback SPA : les routes client (ex. /dashboard, /demo,
      // /top-30-pairs) reçoivent index.html ; l'application prend le relais.
      const index = Bun.file(`${distDir}/index.html`)
      if (await index.exists()) {
        return new Response(index, { headers: SECURITY_HEADERS })
      }

      return new Response('Not found', { status: 404, headers: SECURITY_HEADERS })
    },
  })

  return server
}

if (import.meta.main) {
  const server = createAppServer()
  console.log(`SwiftHelper static server listening on ${server.hostname}:${server.port}`)
}
