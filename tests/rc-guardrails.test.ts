// Sprint 14 — Phase 4 : tests de garde-fous durables (Release Candidate).
//
// Lecture seule, local et déterministe : aucun réseau, aucune écriture, aucune
// horloge, aucun aléa. Le test parcourt les fichiers sources de `src/` et échoue
// si une occurrence interdite y est ajoutée (secrets, réseau, SDK broker,
// primitives d'ordre, activation live / automatisation).
//
// Exceptions contrôlées (documentées, jamais silencieuses) :
// - `src/ml/feature-validation.ts` : le validateur anti-secrets lui-même
//   (regex de détection + libellés de rejet). Son existence est vérifiée
//   positivement par le test « invariants de sécurité critiques présents ».
// - `tests/`, `isolate/`, `node_modules/`, `dist/`, `.git/` : hors périmètre.
//   Les fixtures de tests (secrets factices de rejet) ne sont donc jamais
//   scannées et ne peuvent pas générer de faux positif.
// - Les wrappers `demo-readonly` (`src/providers/`) : admis uniquement parce
//   que le test confirme qu'ils restent locaux, disabled et sans SDK/client
//   réseau (test positif dédié).

import { beforeAll, describe, expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const SRC_ROOT = 'src'
const EXCLUDED_DIRS = new Set(['isolate', 'node_modules', 'dist', '.git'])

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    if (EXCLUDED_DIRS.has(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      collectSourceFiles(full, acc)
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      acc.push(full)
    }
  }
  return acc
}

const SOURCE_FILES = collectSourceFiles(SRC_ROOT).sort()

// Fichiers validateurs anti-secrets : leur rôle est précisément de détecter
// ces motifs. Ils restent exclus des scans secrets, mais leur contenu de
// protection est vérifié positivement plus bas.
const SECRET_VALIDATOR_FILES = new Set(['src/ml/feature-validation.ts'])

// Exemption réseau contrôlée et documentée (v1.0.0 — Phase 10 bis) :
// `src/lib/api-public.ts` et `src/lib/api-private.ts` sont autorisés à
// contenir des appels `fetch` et des URLs de fournisseurs publics (Binance,
// CoinGecko, Alpha Vantage) pour l'activation explicite des données live.
// L'exemption est LIMITÉE au scan réseau : les scans secrets, SDK broker,
// primitives d'ordre et automation continuent de s'appliquer à ces fichiers.
// Tout le reste de `src/` reste soumis à l'interdiction réseau intégrale.
const API_LIVE_FILES = new Set(['src/lib/api-public.ts', 'src/lib/api-private.ts'])

type Violation = { file: string; line: number; pattern: string }

function scan(
  patterns: readonly RegExp[],
  excluded: ReadonlySet<string> = new Set(),
): Violation[] {
  const violations: Violation[] = []
  for (const file of SOURCE_FILES) {
    if (excluded.has(file)) continue
    const lines = (sources.get(file) ?? '').split('\n')
    lines.forEach((line, index) => {
      for (const pattern of patterns) {
        if (pattern.test(line)) {
          violations.push({ file, line: index + 1, pattern: pattern.source })
        }
      }
    })
  }
  return violations
}

function formatViolations(violations: readonly Violation[]): string {
  return violations.map((v) => `  ${v.file}:${v.line} — ${v.pattern}`).join('\n')
}

let sources = new Map<string, string>()

beforeAll(async () => {
  for (const file of SOURCE_FILES) {
    sources.set(file, await Bun.file(file).text())
  }
})

// ---------------------------------------------------------------------------
// 1. Secrets / credentials
// ---------------------------------------------------------------------------

const SECRET_PATTERNS: readonly RegExp[] = [
  // Préfixes de tokens (mêmes règles que les validateurs ML).
  /\b(sk|pk|rk|ak)[_-][A-Za-z0-9]{12,}\b/,
  // GitHub Personal Access Token.
  /\bghp_[A-Za-z0-9]{12,}\b/,
  // Slack tokens (xoxb / xoxa / xoxp / xoxr / xoxs).
  /\bxox[baprs]-[A-Za-z0-9-]{12,}\b/,
  // Clé API Google.
  /\bAIza[0-9A-Za-z_-]{20,}\b/,
  // JWT (header base64url).
  /\beyJ[A-Za-z0-9._-]{20,}\b/,
  // Clé privée PEM.
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  // En-tête d'authentification avec valeur.
  /\b(Authorization|Bearer)\s+[A-Za-z0-9._~+/=-]{8,}\b/,
  // Assignation d'une valeur à une clé sensible.
  /\b(apiKey|api_key|apikey|secret|password|token|credential|privateKey|accessKey|access_token)\s*[:=]\s*["'][^"']{6,}["']/,
]

describe('Scan secrets et credentials', () => {
  test('aucun secret, token, clé ou credential dans src/', () => {
    const violations = scan(SECRET_PATTERNS, SECRET_VALIDATOR_FILES)
    expect(violations, formatViolations(violations)).toEqual([])
  })

  test('le validateur anti-secrets reste présent et complet', () => {
    const validator = sources.get('src/ml/feature-validation.ts') ?? ''
    expect(validator).toContain('SECRET_PATTERN')
    expect(validator).toContain('BEARER_PATTERN')
    expect(validator).toContain('FORBIDDEN_KEY_PATTERN')
    expect(validator).toContain("snapshot.source === 'live'")
  })
})

// ---------------------------------------------------------------------------
// 2. Réseau
// ---------------------------------------------------------------------------

const NETWORK_PATTERNS: readonly RegExp[] = [
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /\bWebSocket\b/,
  /\bEventSource\b/,
  /\baxios\b/,
  /https?:\/\//,
  /\bnode:(http|net|dgram|tls)\b/,
]

describe('Scan réseau', () => {
  test('aucun appel réseau, URL ou import réseau dans src/ (hors fichiers API exemptés)', () => {
    const violations = scan(NETWORK_PATTERNS, API_LIVE_FILES)
    expect(violations, formatViolations(violations)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 3. SDK broker / exchange
// ---------------------------------------------------------------------------

const BROKER_PATTERNS: readonly RegExp[] = [
  // Import statique ou dynamique d'un SDK broker / exchange.
  /(from\s+['"]|import\s*\(\s*['"]|require\(['"])(ccxt|binance|okx|bybit|coinbase|kraken|alpaca)/,
  // ccxt n'a aucune raison légitime d'apparaître ailleurs.
  /\bccxt\b/,
]

describe('Scan SDK broker / exchange', () => {
  test('aucun SDK broker ou exchange importé dans src/', () => {
    const violations = scan(BROKER_PATTERNS)
    expect(violations, formatViolations(violations)).toEqual([])
  })

  test('les wrappers demo-readonly restent locaux, disabled, sans SDK', () => {
    const demo = sources.get('src/providers/demo-readonly.ts') ?? ''
    expect(demo).toContain("mode: 'demo-readonly'")
    expect(demo).toContain("getStatus: async () => 'disabled'")
    expect(demo).not.toMatch(/fetch\s*\(/)
    expect(demo).not.toMatch(/https?:\/\//)

    for (const wrapper of ['src/providers/binance-readonly.ts', 'src/providers/okx-readonly.ts']) {
      const source = sources.get(wrapper) ?? ''
      // Uniquement le wrapper local demo-readonly : aucun SDK externe.
      expect(source).toMatch(/from ['"]\.\/demo-readonly['"]/)
      expect(source).not.toMatch(/from ['"](ccxt|binance|okx|bybit|coinbase|kraken|alpaca)/)
    }
  })
})

// ---------------------------------------------------------------------------
// 4. Ordres
// ---------------------------------------------------------------------------

const ORDER_PATTERNS: readonly RegExp[] = [
  /\b(placeOrder|createOrder|submitOrder|sendOrder|cancelOrder|modifyOrder|newOrder)\b/,
  /\b(marketBuy|marketSell|limitBuy|limitSell)\b/,
]

describe('Scan primitives d’ordre', () => {
  test('aucune primitive de création, modification, annulation ou envoi d’ordre dans src/', () => {
    const violations = scan(ORDER_PATTERNS)
    expect(violations, formatViolations(violations)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 5. Live / automatisation / aléa
// ---------------------------------------------------------------------------

const AUTOMATION_PATTERNS: readonly RegExp[] = [
  /\b(liveTrading|liveEnabled|goLive|switchLive|liveConfirmation)\b/,
  /\b(setInterval|setTimeout|queueMicrotask|cron)\b/,
  /\bMath\.random\b/,
  /\bDate\.now\b/,
]

describe('Scan activation live et automatisation', () => {
  test('aucune activation live, aucun timer, cron, worker ou aléa dans src/', () => {
    const violations = scan(AUTOMATION_PATTERNS)
    expect(violations, formatViolations(violations)).toEqual([])
  })

  test('les modes ML ne contiennent pas live', () => {
    const types = sources.get('src/ml/types.ts') ?? ''
    const modesLine = types.split('\n').find((line) => line.includes('mlModes =')) ?? ''
    expect(modesLine).toContain("'disabled'")
    expect(modesLine).toContain("'shadow'")
    expect(modesLine).not.toContain("'live'")
  })
})

// ---------------------------------------------------------------------------
// 6. Invariants de sécurité critiques (présence, sans modification)
// ---------------------------------------------------------------------------

describe('Invariants de sécurité critiques', () => {
  test('rejet des données live dans la validation des features ML', () => {
    const validator = sources.get('src/ml/feature-validation.ts') ?? ''
    expect(validator).toMatch(/snapshot\.source\s*===\s*['"]live['"]/)
    expect(validator).toMatch(/['"]live-data['"]/)
  })

  test('kill-switch actif par défaut dans les configurations Risk et Selector', () => {
    const risk = sources.get('src/risk/constants.ts') ?? ''
    const selector = sources.get('src/selector/constants.ts') ?? ''
    expect(risk).toMatch(/killSwitchActive:\s*true/)
    expect(selector).toMatch(/killSwitchActive:\s*true/)
  })

  test('flags d’exécution désactivés par défaut', () => {
    const mlConfig = sources.get('src/ml/config.ts') ?? ''
    expect(mlConfig).toMatch(/IRC_ML_LEARNER_ENABLED\s*=\s*false/)
    expect(mlConfig).toMatch(/ML_EXPORT_NIGHTLY_ENABLED\s*=\s*false/)

    const scheduler = sources.get('src/scheduler/types.ts') ?? ''
    expect(scheduler).toMatch(/schedulerEnabled:\s*false/)

    const worker = sources.get('src/worker/types.ts') ?? ''
    expect(worker).toMatch(/workerEnabled:\s*false/)

    const notifications = sources.get('src/notifications/types.ts') ?? ''
    expect(notifications).toMatch(/notificationsEnabled:\s*false/)

    const exports = sources.get('src/exports/types.ts') ?? ''
    expect(exports).toMatch(/nightlyExportEnabled:\s*false/)
  })

  test('executionAllowed reste littéralement false : aucun true, partout false', () => {
    const violationsTrue = scan([/executionAllowed\s*:\s*true/])
    expect(violationsTrue, formatViolations(violationsTrue)).toEqual([])

    for (const contract of [
      'src/paper/types.ts',
      'src/scheduler/types.ts',
      'src/worker/types.ts',
      'src/notifications/types.ts',
      'src/exports/types.ts',
      'src/ml/types.ts',
    ]) {
      expect(sources.get(contract) ?? '').toMatch(/executionAllowed:\s*false/)
    }
  })

  test('le périmètre scanné est réellement couvert', () => {
    expect(SOURCE_FILES.length).toBeGreaterThan(40)
    expect(SOURCE_FILES).toContain('src/App.tsx')
    expect(SOURCE_FILES).toContain('src/ml/feature-validation.ts')
    expect(SOURCE_FILES).toContain('src/providers/demo-readonly.ts')
  })
})
