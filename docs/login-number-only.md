# Champ de connexion « number only » — v1.0.0, Phase 14

**Projet :** SwiftHelper Clean
**Référence :** `main = v1.0.0^{} = 8eaef2b69aab4e6a5595c088fa8998506751fc2c`
**Nature :** durcissement du champ de connexion (PIN code à 8 chiffres) : chiffres uniquement,
validation côté client et côté logique, sécurité (hachage, aucun stockage en clair).

---

## 1. Objectif

Le champ de connexion (authentification par PIN code à 8 chiffres) n'accepte **que des
chiffres** : aucune lettre, aucun caractère spécial. La validation est appliquée à trois
niveaux : saisie (nettoyage), soumission (client) et logique d'authentification (serveur
logique, fail-closed).

## 2. Fichiers modifiés / créés

- `src/lib/auth.ts` (modifié) — helpers purs et garde logique :
  - `PIN_PATTERN = /^\d{8}$/` : regex unique (source de vérité partagée UI/logique) ;
  - `isValidPin(pin)` : valide exactement 8 chiffres ;
  - `sanitizePinInput(raw)` : nettoie la saisie (chiffres uniquement, 8 max — frappe et collage) ;
  - `createAuthStore().login` : **refus fail-closed** d'un PIN malformé (7/9 chiffres, lettres,
    caractères spéciaux) avant toute comparaison de hachage.
- `src/pages/LoginPage.tsx` (modifié) — champ PIN `type="password"` + `inputMode="numeric"` +
  `pattern="[0-9]{8}"` + `maxLength={8}`, saisie nettoyée par `sanitizePinInput`, soumission
  validée par `isValidPin` avec message dédié.
- `tests/login-number-only.test.ts` (créé) — nettoyage, validation, garde serveur, sécurité,
  branchement UI.
- `docs/login-number-only.md` (créé) — ce document.

## 3. Validation

| Niveau | Règle | Résultat |
| --- | --- | --- |
| Saisie (champ) | `inputMode="numeric"`, `pattern="[0-9]{8}"`, `maxLength={8}`, nettoyage `sanitizePinInput` (chiffres seuls, 8 max) | lettres et caractères spéciaux impossibles à saisir (frappe ou collage) |
| Client (soumission) | `isValidPin` : `/^\d{8}$/` | message d'erreur : « Le PIN doit contenir exactement 8 chiffres — aucune lettre ni caractère spécial. » |
| Logique (auth) | garde dans `login()` avant comparaison de hachage | `invalid_pin` fail-closed, aucune session, aucun coût de hachage |

## 4. Sécurité

- **PIN jamais stocké en clair** : `src/lib/users.ts` ne contient que `pinHash`
  (SHA-256 salé, `AUTH_PIN_SALT`), jamais le PIN (vérifié par test).
- **Hachage déterministe** : `hashPin` produit un digest SHA-256 (64 hex) — testé.
- **Rate limiting inchangé** : 5 tentatives / 60 s (défense opérationnelle principale).
- Aucun réseau, aucune horloge, aucun aléa ajouté ; `bun.lock` et `package.json` inchangés ;
  aucun changement métier (sentinel/selector/risk/paper/ml intacts).

## 5. Tests

`tests/login-number-only.test.ts` (14 tests) : nettoyage (lettres/spéciaux retirés, 8 max,
vide, déterminisme), validation (8 chiffres valides, 7/9 refusés, lettres/spéciaux refusés),
garde serveur (malformé → `invalid_pin`, identifiant inconnu → `unknown_user`, PIN valide
inchangé), sécurité (hachage, `users` sans PIN en clair), branchement UI (attributs du champ,
helpers partagés, message d'erreur).
