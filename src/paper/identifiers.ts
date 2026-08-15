// Identifiants déterministes (FNV-1a 32 bits) : aucun aléa, aucune horloge.

export function deterministicId(parts: readonly (string | number)[]): string {
  let hash = 0x811c9dc5
  const seed = parts.join(':')
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `paper-${(hash >>> 0).toString(16).padStart(8, '0')}`
}

export function deterministicPlanId(
  symbol: string,
  direction: string,
  strategy: string,
  openedAt: string,
): string {
  return deterministicId(['plan', symbol, direction, strategy, openedAt])
}
