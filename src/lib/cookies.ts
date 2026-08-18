// Consentement aux cookies — logique pure, sans horloge, sans aléa, sans réseau.
// La persistance (localStorage) vit dans `src/hooks/useCookieConsent.ts`.

export type CookieCategory = 'necessary' | 'statistics' | 'marketing'

export type CookieConsent = {
  necessary: true
  statistics: boolean
  marketing: boolean
}

export type ConsentChoice = 'all' | 'necessary'

export const cookieCategories: readonly CookieCategory[] = [
  'necessary',
  'statistics',
  'marketing',
]

export function buildConsent(choice: ConsentChoice): CookieConsent {
  return {
    necessary: true,
    statistics: choice === 'all',
    marketing: choice === 'all',
  }
}
