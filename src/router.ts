// Routeur client minimal, sans dépendance.
//
// Lecture du chemin courant et navigation via `history.pushState` + événement
// `popstate` synthétique. Aucun timer, aucun aléa, aucun réseau, aucune URL
// absolue. Les sessions étant en mémoire, la navigation reste côté client afin
// de ne pas recharger la page (un rechargement perdrait la session).

export function getPath(): string {
  if (typeof window === 'undefined') return '/'
  return window.location.pathname
}

export function navigate(path: string): void {
  if (typeof window === 'undefined') return
  if (getPath() === path) return
  window.history.pushState({}, '', path)
  window.dispatchEvent(new Event('popstate'))
}
