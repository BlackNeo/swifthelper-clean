// Sprint 17 — Gouvernance de version : test statique de la métadonnée.
//
// Strictement local, déterministe et lecture seule : aucune écriture, aucun
// réseau, aucun shell, aucun `git fetch`, aucun `spawn`, aucun `Date.now()`,
// aucun `Math.random()`. Le test ne dépend pas de l'état du clone : les règles
// SemVer et la relation package/tag sont testées via des helpers purs avec des
// fixtures en mémoire ; seuls deux tests lisent l'état réel local (package.json
// et les refs de tags de `.git/`), avec un comportement informatif si aucun tag
// de release valide n'est présent.
//
// Limite documentée : le caractère ANNOTÉ d'un tag (objet `tag` vs commit) n'est
// PAS vérifié par ce test — il ne traite que les NOMS de refs. La vérification
// « annoté » relève de la procédure de clôture Git (`git show <tag>`).
//
// Fenêtre de clôture (Sprint 17, trajectoire A) : tant que le tag annoté de
// clôture n'est pas créé, `package.json.version` peut être exactement la
// PROCHAINE version patch/minor après le dernier tag local — état temporaire
// déclaré explicitement via `{ closingWindow: true }` (status 'pending-release').
// Exception v1.0.0 (release initiale majeure) : le passage 0.x → 1.0.0 est la
// seule transition de major admise dans cette fenêtre (voir `isNextRelease`).
// Toute divergence arbitraire reste fail-closed ; après création du tag, seul
// l'alignement strict est accepté.

import { describe, expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'

// ---------------------------------------------------------------------------
// Types et helpers purs (testés via fixtures en mémoire)
// ---------------------------------------------------------------------------

type SemVer = { major: number; minor: number; patch: number }

type ParseSemVerResult =
  | { ok: true; text: string; value: SemVer }
  | { ok: false; reason: string }

type ParseReleaseTagResult =
  | { ok: true; tag: string; version: string; sem: SemVer }
  | { ok: false; reason: string }

type LatestReleaseTag =
  | { found: true; tag: string; version: string; sem: SemVer }
  | { found: false }

type VersionAlignment =
  | { status: 'invalid-package'; message: string }
  | { status: 'no-release-tags'; message: string }
  | { status: 'mismatch'; expected: string; actual: string; message: string }
  | { status: 'pending-release'; version: string; latestTag: string; nextTag: string; message: string }
  | { status: 'aligned'; version: string }

// SemVer strict : exactement X.Y.Z, composantes numériques sans zéros de tête
// (seul « 0 » seul est autorisé). Pré-release et build metadata sont refusés :
// la convention du dépôt est `vX.Y.Z` nu.
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/

function parseSemVer(version: unknown): ParseSemVerResult {
  if (typeof version !== 'string' || version.trim() === '') {
    return { ok: false, reason: 'version absente ou non chaîne' }
  }
  const text = version.trim()
  const match = SEMVER_RE.exec(text)
  if (!match) {
    return { ok: false, reason: `« ${text} » n'est pas un SemVer strict X.Y.Z` }
  }
  const major = Number(match[1])
  const minor = Number(match[2])
  const patch = Number(match[3])
  // « 01.2.3 », « 1.02.3 »… : la re-sérialisation détecte les zéros non autorisés.
  if (String(major) !== match[1] || String(minor) !== match[2] || String(patch) !== match[3]) {
    return { ok: false, reason: `« ${text} » contient des zéros non autorisés` }
  }
  return { ok: true, text, value: { major, minor, patch } }
}

// Tag de release : uniquement `vX.Y.Z` (préfixe `v` obligatoire, puis SemVer strict).
function parseReleaseTag(tagName: unknown): ParseReleaseTagResult {
  if (typeof tagName !== 'string' || !tagName.startsWith('v')) {
    return { ok: false, reason: 'tag non chaîne ou sans préfixe v' }
  }
  const parsed = parseSemVer(tagName.slice(1))
  if (!parsed.ok) return { ok: false, reason: parsed.reason }
  return { ok: true, tag: tagName, version: parsed.text, sem: parsed.value }
}

// Comparaison numérique par composante (jamais lexicographique) : v0.1.9 < v0.10.0.
function compareSemVer(a: SemVer, b: SemVer): number {
  for (const key of ['major', 'minor', 'patch'] as const) {
    if (a[key] !== b[key]) return a[key] < b[key] ? -1 : 1
  }
  return 0
}

// Dernier tag de release : ignore tout tag non `vX.Y.Z` (non SemVer, pré-release,
// sans préfixe, non chaîne). Retourne `found: false` si aucun tag valide.
function latestReleaseTag(tagNames: readonly unknown[]): LatestReleaseTag {
  let best: { tag: string; version: string; sem: SemVer } | null = null
  for (const name of tagNames) {
    const parsed = parseReleaseTag(name)
    if (!parsed.ok) continue
    if (best === null || compareSemVer(parsed.sem, best.sem) > 0) {
      best = { tag: parsed.tag, version: parsed.version, sem: parsed.sem }
    }
  }
  return best ? { found: true, tag: best.tag, version: best.version, sem: best.sem } : { found: false }
}

// Fenêtre de clôture (étroite) : la version package doit être EXACTEMENT le
// prochain patch ou le prochain minor du dernier tag de release — jamais un
// saut de major arbitraire, jamais une version plus éloignée, jamais une
// version antérieure.
//
// Exception UNIQUE et documentée (release v1.0.0, Sprint v1.0.0) : le passage
// 0.x.y → 1.0.0 (release initiale majeure, sortie de la série 0.x) est accepté
// comme prochaine version ; tout autre saut de major reste rejeté.
function isNextRelease(version: string, latest: SemVer): boolean {
  const parsed = parseSemVer(version)
  if (!parsed.ok) return false
  const { major, minor, patch } = parsed.value
  // Release initiale documentée : 0.x.y → 1.0.0.
  if (latest.major === 0 && major === 1 && minor === 0 && patch === 0) return true
  if (major !== latest.major) return false
  if (minor === latest.minor) return patch === latest.patch + 1 // prochain patch
  if (minor === latest.minor + 1) return patch === 0 // prochain minor
  return false
}

// Règle stricte : package.json.version === dernier tag de release local sans le
// préfixe `v`. Fail-closed : package invalide → 'invalid-package' ; divergence →
// 'mismatch' avec message explicite ; aucun tag valide → 'no-release-tags'
// (informatif, non bloquant : la cohérence n'est pas vérifiable localement).
//
// Exception UNIQUE et étroite : si l'option `closingWindow` est déclarée (état
// documenté de préparation de clôture) ET que la version package est exactement
// le prochain patch/minor après le dernier tag, le statut 'pending-release' est
// retourné (temporaire, non bloquant) — le tag annoté correspondant sera créé
// au commit de clôture. Toute divergence arbitraire reste 'mismatch' (fail-closed),
// y compris avec `closingWindow`.
function checkVersionAlignment(
  pkgVersion: unknown,
  tagNames: readonly unknown[],
  options: { closingWindow?: boolean } = {},
): VersionAlignment {
  const parsed = parseSemVer(pkgVersion)
  if (!parsed.ok) {
    return {
      status: 'invalid-package',
      message: `Version package invalide ou absente : attendu une chaîne SemVer stricte X.Y.Z (reçu : ${typeof pkgVersion === 'string' ? `« ${pkgVersion} »` : String(pkgVersion ?? 'undefined')}).`,
    }
  }
  const latest = latestReleaseTag(tagNames)
  if (!latest.found) {
    return {
      status: 'no-release-tags',
      message: 'Aucun tag de release SemVer (vX.Y.Z) trouvé localement — cohérence non vérifiable, comportement informatif et non bloquant.',
    }
  }
  if (parsed.text !== latest.version) {
    if (options.closingWindow === true && isNextRelease(parsed.text, latest.sem)) {
      return {
        status: 'pending-release',
        version: parsed.text,
        latestTag: latest.tag,
        nextTag: `v${parsed.text}`,
        message: `Version package « ${parsed.text} » = prochaine version (patch/minor) après le dernier tag de release local « ${latest.tag} » — fenêtre de clôture TEMPORAIRE déclarée : le tag annoté « v${parsed.text} » sera créé au commit de clôture ; après sa création, seul l'alignement strict est accepté.`,
      }
    }
    return {
      status: 'mismatch',
      expected: latest.version,
      actual: parsed.text,
      message: `Version package « ${parsed.text} » divergente du dernier tag de release local « ${latest.tag} » (attendu « ${latest.version} ») — règle : package.json.version === dernier tag SemVer vX.Y.Z sans préfixe v.`,
    }
  }
  return { status: 'aligned', version: parsed.text }
}

// ---------------------------------------------------------------------------
// Lecture locale de l'état réel (package.json et refs de tags), sans réseau,
// sans shell : refs loose (`.git/refs/tags/`) + refs packed (`.git/packed-refs`).
// ---------------------------------------------------------------------------

async function readPackageJson(): Promise<{ version?: unknown; scripts?: Record<string, unknown> }> {
  const raw = await Bun.file('package.json').text()
  return JSON.parse(raw) as { version?: unknown; scripts?: Record<string, unknown> }
}

async function readLocalTagNames(): Promise<string[]> {
  const tags = new Set<string>()
  try {
    const loose = readdirSync('.git/refs/tags')
    for (const name of loose) tags.add(name)
  } catch {
    // Pas de refs loose locales (clone sans tags) — non bloquant.
  }
  try {
    const packed = await Bun.file('.git/packed-refs').text()
    for (const line of packed.split('\n')) {
      const match = /\brefs\/tags\/(.+)$/.exec(line.trim())
      if (match) tags.add(match[1])
    }
  } catch {
    // Pas de packed-refs — non bloquant.
  }
  return [...tags]
}

// ---------------------------------------------------------------------------
// 1. parseSemVer — validité SemVer stricte
// ---------------------------------------------------------------------------

describe('parseSemVer — règles SemVer strictes', () => {
  test('1. version package valide (0.10.0 accepté)', () => {
    const result = parseSemVer('0.10.0')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.text).toBe('0.10.0')
      expect(result.value).toEqual({ major: 0, minor: 10, patch: 0 })
    }
  })

  test('2. version package absente rejetée', () => {
    expect(parseSemVer(undefined).ok).toBe(false)
    expect(parseSemVer('').ok).toBe(false)
    expect(parseSemVer('   ').ok).toBe(false)
  })

  test('3. version package non chaîne rejetée', () => {
    expect(parseSemVer(42).ok).toBe(false)
    expect(parseSemVer(null).ok).toBe(false)
    expect(parseSemVer({ version: '0.10.0' }).ok).toBe(false)
  })

  test('4. version package SemVer invalide rejetée', () => {
    expect(parseSemVer('1.2').ok).toBe(false) // deux composantes
    expect(parseSemVer('1.2.3.4').ok).toBe(false) // quatre composantes
    expect(parseSemVer('abc').ok).toBe(false) // non numérique
    expect(parseSemVer('01.2.3').ok).toBe(false) // zéro de tête
    expect(parseSemVer('1.02.3').ok).toBe(false) // zéro de tête
    expect(parseSemVer('1.2.03').ok).toBe(false) // zéro de tête
    expect(parseSemVer('1.2.3-beta').ok).toBe(false) // pré-release refusée (strict X.Y.Z)
    expect(parseSemVer('1.2.3+build').ok).toBe(false) // build metadata refusée
    expect(parseSemVer('0.1.0').ok).toBe(true) // « 0 » seul autorisé
    expect(parseSemVer('1.0.0').ok).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 2. parseReleaseTag — extraction et filtrage des tags
// ---------------------------------------------------------------------------

describe('parseReleaseTag — tags de release vX.Y.Z', () => {
  test('5. extraction v0.10.0 => 0.10.0', () => {
    const result = parseReleaseTag('v0.10.0')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tag).toBe('v0.10.0')
      expect(result.version).toBe('0.10.0')
      expect(result.sem).toEqual({ major: 0, minor: 10, patch: 0 })
    }
  })

  test('tags non conformes rejetés (préfixe manquant, pré-release, non chaîne)', () => {
    expect(parseReleaseTag('0.10.0').ok).toBe(false) // sans préfixe v
    expect(parseReleaseTag('v1.2.3-beta').ok).toBe(false) // pré-release
    expect(parseReleaseTag('vNext').ok).toBe(false) // non SemVer
    expect(parseReleaseTag('release-candidate').ok).toBe(false)
    expect(parseReleaseTag(42).ok).toBe(false) // non chaîne
    expect(parseReleaseTag('v01.2.3').ok).toBe(false) // zéro de tête
  })
})

// ---------------------------------------------------------------------------
// 3. compareSemVer — comparaison numérique
// ---------------------------------------------------------------------------

describe('compareSemVer — comparaison numérique par composante', () => {
  test('7. v0.1.9 < v0.10.0 (numérique, jamais lexicographique)', () => {
    const a = parseSemVer('0.1.9')
    const b = parseSemVer('0.10.0')
    expect(a.ok && b.ok).toBe(true)
    if (a.ok && b.ok) {
      expect(compareSemVer(a.value, b.value)).toBe(-1)
      expect(compareSemVer(b.value, a.value)).toBe(1)
    }
  })

  test('égalité et ordre major/minor/patch', () => {
    const v100 = parseSemVer('1.0.0')
    const v101 = parseSemVer('1.0.1')
    const v110 = parseSemVer('1.1.0')
    const v200 = parseSemVer('2.0.0')
    if (v100.ok && v101.ok && v110.ok && v200.ok) {
      expect(compareSemVer(v100.value, v100.value)).toBe(0)
      expect(compareSemVer(v100.value, v101.value)).toBe(-1)
      expect(compareSemVer(v101.value, v110.value)).toBe(-1)
      expect(compareSemVer(v110.value, v200.value)).toBe(-1)
    }
  })
})

// ---------------------------------------------------------------------------
// 4. latestReleaseTag — dernier tag de release
// ---------------------------------------------------------------------------

describe('latestReleaseTag — dernier tag de release local', () => {
  test('6. tags non SemVer ignorés dans la recherche du plus récent', () => {
    const result = latestReleaseTag(['v0.9.0', 'release-candidate', 'vNext', 'v1.2', '0.10.0', 42])
    expect(result.found).toBe(true)
    if (result.found) {
      expect(result.tag).toBe('v0.9.0')
      expect(result.version).toBe('0.9.0')
    }
  })

  test('8. dernier tag correct sur une séquence historique réelle', () => {
    const tags = ['v0.1.1', 'v0.1.9', 'v0.2.0', 'v0.9.0', 'v0.10.0']
    const result = latestReleaseTag(tags)
    expect(result.found).toBe(true)
    if (result.found) {
      expect(result.tag).toBe('v0.10.0')
      expect(result.version).toBe('0.10.0')
    }
  })

  test('aucun tag valide => found false', () => {
    expect(latestReleaseTag([]).found).toBe(false)
    expect(latestReleaseTag(['vNext', 'nope', '0.9.0', null]).found).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 5. checkVersionAlignment — relation version package / tag de release
// ---------------------------------------------------------------------------

describe('checkVersionAlignment — règle package.json.version === dernier tag sans v', () => {
  test('9. version package alignée acceptée', () => {
    const result = checkVersionAlignment('0.10.0', ['v0.9.0', 'v0.10.0'])
    expect(result.status).toBe('aligned')
    if (result.status === 'aligned') expect(result.version).toBe('0.10.0')
  })

  test('10. divergence package/tag rejetée avec message explicite', () => {
    const result = checkVersionAlignment('0.9.0', ['v0.10.0'])
    expect(result.status).toBe('mismatch')
    if (result.status === 'mismatch') {
      expect(result.expected).toBe('0.10.0')
      expect(result.actual).toBe('0.9.0')
      expect(result.message).toContain('0.10.0')
      expect(result.message).toContain('0.9.0')
      expect(result.message).toContain('v0.10.0')
    }
  })

  test('11. absence de tag valide : comportement informatif documenté, non bloquant', () => {
    const result = checkVersionAlignment('0.10.0', [])
    expect(result.status).toBe('no-release-tags')
    if (result.status === 'no-release-tags') {
      expect(result.message).toMatch(/informatif/)
      expect(result.message).toMatch(/non bloquant/)
    }
    const mixed = checkVersionAlignment('0.10.0', ['vNext', '0.10.0'])
    expect(mixed.status).toBe('no-release-tags')
  })

  test('package invalide => fail-closed explicite, même avec des tags présents', () => {
    expect(checkVersionAlignment(undefined, ['v0.10.0']).status).toBe('invalid-package')
    expect(checkVersionAlignment('1.2', ['v0.10.0']).status).toBe('invalid-package')
    expect(checkVersionAlignment(42, ['v0.10.0']).status).toBe('invalid-package')
  })
})

// ---------------------------------------------------------------------------
// 5bis. Fenêtre de clôture — isNextRelease et pending-release (étroit et
// documenté, jamais une tolérance de divergence arbitraire)
// ---------------------------------------------------------------------------

describe('isNextRelease — prochaine version patch/minor uniquement', () => {
  test('prochain patch et prochain minor acceptés, jamais major ni saut', () => {
    const latest = { major: 0, minor: 10, patch: 0 }
    expect(isNextRelease('0.10.1', latest)).toBe(true) // prochain patch
    expect(isNextRelease('0.11.0', latest)).toBe(true) // prochain minor
    expect(isNextRelease('0.10.0', latest)).toBe(false) // même version (aligné, pas pending)
    expect(isNextRelease('0.10.2', latest)).toBe(false) // saut de patch
    expect(isNextRelease('0.12.0', latest)).toBe(false) // saut de minor
    expect(isNextRelease('1.0.0', latest)).toBe(true) // release initiale 0.x → 1.0.0 documentée
    expect(isNextRelease('2.0.0', latest)).toBe(false) // autre saut de major interdit
    expect(isNextRelease('0.9.0', latest)).toBe(false) // version antérieure
    expect(isNextRelease('0.10.1-beta', latest)).toBe(false) // non SemVer strict
  })
})

describe('checkVersionAlignment — fenêtre pré-tag documentée (pending-release)', () => {
  test('prochaine version pré-tag documentée => pending accepté (closingWindow déclaré)', () => {
    const result = checkVersionAlignment('0.11.0', ['v0.10.0'], { closingWindow: true })
    expect(result.status).toBe('pending-release')
    if (result.status === 'pending-release') {
      expect(result.version).toBe('0.11.0')
      expect(result.latestTag).toBe('v0.10.0')
      expect(result.nextTag).toBe('v0.11.0')
      expect(result.message).toMatch(/temporaire/i)
    }
    const nextPatch = checkVersionAlignment('0.10.1', ['v0.10.0'], { closingWindow: true })
    expect(nextPatch.status).toBe('pending-release')
  })

  test('divergence arbitraire => fail-closed, même avec fenêtre déclarée', () => {
    expect(checkVersionAlignment('0.9.0', ['v0.10.0'], { closingWindow: true }).status).toBe('mismatch')
    expect(checkVersionAlignment('0.12.0', ['v0.10.0'], { closingWindow: true }).status).toBe('mismatch')
    // 1.0.0 depuis 0.10.0 = release initiale documentée (acceptée) ; 2.0.0 reste un saut arbitraire.
    expect(checkVersionAlignment('1.0.0', ['v0.10.0'], { closingWindow: true }).status).toBe('pending-release')
    expect(checkVersionAlignment('2.0.0', ['v0.10.0'], { closingWindow: true }).status).toBe('mismatch')
  })

  test('sans fenêtre déclarée, la règle stricte reste fail-closed', () => {
    // Défaut : aucune option => toute divergence est un échec explicite.
    const result = checkVersionAlignment('0.11.0', ['v0.10.0'])
    expect(result.status).toBe('mismatch')
    if (result.status === 'mismatch') {
      expect(result.expected).toBe('0.10.0')
      expect(result.actual).toBe('0.11.0')
    }
  })

  test('après ajout simulé de v0.11.0 => alignement strict vert', () => {
    const tags = ['v0.9.0', 'v0.10.0', 'v0.11.0']
    expect(checkVersionAlignment('0.11.0', tags).status).toBe('aligned')
    // Même avec la fenêtre déclarée, un tag présent prime : alignement strict.
    expect(checkVersionAlignment('0.11.0', tags, { closingWindow: true }).status).toBe('aligned')
  })
})

// ---------------------------------------------------------------------------
// 6. État réel local (lecture seule)
// ---------------------------------------------------------------------------

describe('État réel du dépôt (lecture seule, sans réseau)', () => {
  test('12. package.json réel : version 1.0.0 (release v1.0.0) et scripts structurellement stables', async () => {
    const pkg = await readPackageJson()
    expect(pkg.version).toBe('1.0.0')
    // Stabilité structurelle uniquement : les clés de scripts sont exactement
    // dev, build, preview, lint (le contenu des scripts n'est pas vérifié).
    expect(Object.keys(pkg.scripts ?? {}).sort()).toEqual(['build', 'dev', 'lint', 'preview'])
  })

  test('13. refs locales : fenêtre de clôture déclarée (1.0.0 pré-tag) ; alignement strict après création de v1.0.0', async () => {
    const pkg = await readPackageJson()
    const tags = await readLocalTagNames()
    const latest = latestReleaseTag(tags)
    if (!latest.found) {
      // Aucun tag de release local : comportement informatif (documenté), non bloquant.
      expect(latest.found).toBe(false)
      return
    }
    // État réel : package 1.0.0, dernier tag v0.11.3 — fenêtre de clôture
    // EXPLICITEMENT déclarée (tag annoté v1.0.0 créé au commit de clôture).
    // La fenêtre est étroite : 1.0.0 est la release initiale majeure documentée
    // (0.x → 1.0.0), unique exception de saut de major admise.
    const result = checkVersionAlignment(pkg.version, tags, { closingWindow: true })
    if (latest.version === pkg.version) {
      // v1.0.0 publié (ou autre état aligné) : alignement strict.
      expect(result.status).toBe('aligned')
      if (result.status === 'aligned') expect(result.version).toBe(pkg.version)
    } else {
      // Fenêtre pré-tag : pending-release accepté, jamais un échec.
      expect(result.status).toBe('pending-release')
      if (result.status === 'pending-release') {
        expect(result.version).toBe('1.0.0')
        expect(result.latestTag).toBe(latest.tag)
        expect(result.nextTag).toBe('v1.0.0')
        expect(result.message).toMatch(/temporaire/i)
      }
      // Après ajout simulé de v1.0.0 aux refs => alignement strict vert.
      const afterTag = checkVersionAlignment(pkg.version, [...tags, 'v1.0.0'])
      expect(afterTag.status).toBe('aligned')
    }
  })

  test('limite documentée : le caractère annoté des tags n’est pas vérifié ici', () => {
    // Ce test statique ne traite que les NOMS de refs (`refs/tags/vX.Y.Z`) et
    // ne parse jamais les objets Git (`.git/objects/`). La vérification du
    // caractère ANNOTÉ d'un tag (`git show <tag>` → objet `tag`) appartient à
    // la procédure de clôture Git, hors périmètre de ce fichier.
    expect(parseReleaseTag('v0.11.0').ok).toBe(true)
  })
})
