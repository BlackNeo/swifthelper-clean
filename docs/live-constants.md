# Constantes live dans les dashboards — v1.0.0, Phase 12

**Projet :** SwiftHelper Clean
**Référence :** `main = v1.0.0^{} = 8eaef2b69aab4e6a5595c088fa8998506751fc2c`
**Nature :** branchement UI de l'activation réseau des API publiques (Phase 10) dans les dashboards.

---

## 1. Objectif

Afficher les constantes de marché récupérées en temps réel (prix, volume, capitalisation,
indicateurs techniques) dans les dashboards, via `fetchLivePublicConstants`
(`src/lib/api-public.ts`, activée en Phase 10). Les données mocks du mode démo restent
disponibles et **sans aucun appel réseau** sur la page publique `/demo`.

## 2. Composants créés

| Fichier | Rôle |
| --- | --- |
| `src/components/LiveConstantsPanel.tsx` | Panneau principal : état, récupération live, filtrage par rôle, bouton « Actualiser », bannière rate-limit. Mode `demo` pour la page publique. |
| `src/components/LivePrice.tsx` | Carte « Prix BTC/USDT » (Binance). |
| `src/components/LiveVolume.tsx` | Carte « Volume BTC/USDT 24h » (Binance). |
| `src/components/LiveMetrics.tsx` | Carte « Métriques de marché » : capitalisation (CoinGecko), RSI et SMA (Alpha Vantage). |

### Fonctionnement du panneau

- **Montage** : une récupération unique via `fetchLivePublicConstants()` (opt-in Phase 10).
- **Actualisation** : bouton manuel uniquement — **aucun timer**, aucun rafraîchissement
  automatique (conforme au scan RC).
- **Garde-fous hérités de la Phase 10** : timeout 5 s par appel, rate limiting 10 appels/minute
  (limiteur partagé), retry 1, fallback « — » sur erreur, Alpha Vantage optionnel sans clé (`skip`).
- **Statuts affichés** : `en direct` (ok) · `erreur` (error) · `non configuré` (skip) ·
  `chargement` (loading) · `démo` (demo).
- **Fail-closed** : avant la première réponse, chaque constante affiche « — » avec le statut
  `chargement` ; en cas d'échec réseau, le fallback « — » est affiché (jamais d'exception vers l'UI).

## 3. Accès par rôle

Le panneau applique la grille d'accès existante (`getPublicConstantsForRole` +
`filterLiveConstantsForRole`, même logique que les constantes documentées) :

| Rôle | Constantes visibles |
| --- | --- |
| Viewer | Capitalisation BTC uniquement. |
| Trader | Prix, volume, capitalisation. |
| Pro | Prix, volume, capitalisation. |
| Super-Admin / Admin | Prix, volume, capitalisation, RSI (14). |
| God Mode | Toutes : prix, volume, capitalisation, RSI (14), SMA (20). |

Aucune constante n'est récupérée pour un rôle qui ne peut pas la voir : le filtre est appliqué
**après** la récupération (les 5 constantes sont toujours fetchées, le rôle détermine l'affichage —
coût réseau borné à 10 appels/minute quelle que soit la fréquence de rafraîchissement).

## 4. Pages branchées

- `GodModeDashboard`, `SuperAdminDashboard`, `AdminDashboard`, `ProDashboard`,
  `TraderDashboard`, `ViewerDashboard` : remplacement du panneau statique
  (`PublicConstantsPanel`, valeurs « — ») par `LiveConstantsPanel`.
- `TestSessionsPage` (God Mode) : `LiveConstantsPanel` intégré pour surveiller les constantes
  pendant la gestion des sessions de test.
- `DemoDashboard` (publique, `/demo`) : `<LiveConstantsPanel demo />` — **aucune lecture réseau**,
  valeurs synthétiques déterministes marquées `démo`, grille « trader » (prix, volume,
  capitalisation) pour rester cohérent avec l'accès par rôle.

## 5. Sécurité et garde-fous

- Les composants UI restent **hors exemption RC** : aucun `fetch(`, aucune URL absolue, aucun
  timer, aucun `Date.now`/`Math.random` dans ces fichiers (vérifié par test).
- Seul `src/lib/api-public.ts` (exemption contrôlée Phase 10 bis) contient les appels réseau.
- Aucune clé API privée, aucun broker, aucun ordre, aucune exécution : le panneau est en lecture
  seule et `executionAllowed` reste `false`.
- En test : aucun réseau réel — les tests couvrent le filtre pur (fonction `filterLiveConstantsForRole`)
  et le branchement par lecture de fichiers.

## 6. Fichiers modifiés / créés

- Créés : `src/components/LiveConstantsPanel.tsx`, `LivePrice.tsx`, `LiveVolume.tsx`,
  `LiveMetrics.tsx`, `tests/live-constants.test.ts`, ce document.
- Modifiés : `src/lib/api-public.ts` (+ `filterLiveConstantsForRole`, fonction pure),
  les 6 dashboards, `DemoDashboard.tsx`, `TestSessionsPage.tsx`, `src/styles.css` (styles live).
- Inchangés : `bun.lock`, `package.json`, `src/` métier (sentinel/selector/risk/paper/ml/…).
