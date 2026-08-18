# Audit v1.0.0 — licences, vulnérabilités, sécurité

Rapport d'audit de la release **v1.0.0** (Phase 5). Réseau autorisé
exclusivement pour `bun audit` (registre Bun) ; aucun autre appel réseau,
aucune exécution, aucun broker.

- **Date** : clôture v1.0.0
- **Référence** : `v0.11.3^{} = 942b0175b42c6caebbffc7af03d398e85c835b86`
- **Outil** : Bun `1.3.14` — `bun audit`

---

## 1. Vulnérabilités (CVE)

```
$ bun audit
bun audit v1.3.14 (0d9b296a)
No vulnerabilities found
```

**Résultat : aucune vulnérabilité signalée** sur l'ensemble du graphe de
dépendances (résolutions de `bun.lock`).

- Aucun CVE critique, élevé, modéré ou faible signalé.
- Aucun correctif à appliquer : la politique de dépendances reste inchangée
  (`--frozen-lockfile`, aucune mise à jour sans accord).
- Limite : audit ponctuel à la date de clôture ; non re-vérifié en continu
  (à intégrer à un pipeline CI futur).

## 2. Licences

### Dépendances directes (8)

| Dépendance | Version résolue | Type | Licence |
|---|---|---|---|
| `@supabase/supabase-js` | 2.112.3 | prod | MIT |
| `react` | 18.3.1 | prod | MIT |
| `react-dom` | 18.3.1 | prod | MIT |
| `@types/react` | 18.3.31 | dev | MIT |
| `@types/react-dom` | 18.3.7 | dev | MIT |
| `@vitejs/plugin-react` | 4.7.0 | dev | MIT |
| `typescript` | 5.9.3 | dev | Apache-2.0 |
| `vite` | 6.4.3 | dev | MIT |

### Graphe complet (79 paquets installés)

| Licence | Nombre |
|---|---|
| MIT | 69 |
| ISC | 5 |
| Apache-2.0 | 2 |
| BSD-3-Clause | 1 (`source-map-js`) |
| CC-BY-4.0 | 1 (`caniuse-lite`, données de compatibilité) |
| 0BSD | 1 |

**Résultat : toutes les licences sont permissives** (MIT, ISC, Apache-2.0,
BSD-3-Clause, 0BSD, CC-BY-4.0 pour données). Aucun copyleft (GPL/LGPL/AGPL),
aucune licence propriétaire.

- Source : champs `license` des `package.json` installés localement
  (`node_modules`), lecture seule, sans réseau.
- Limite : `bun.lock` (format v1) n'embarque pas de champ licence ; cette
  attestation est ponctuelle et ne couvre pas les mises à jour futures.

## 3. Sécurité

- **Secrets** : aucun secret, token, clé ou credential dans `src/` (scan
  `tests/rc-guardrails.test.ts` vert — 13 tests / 41 assertions) ; aucun PIN
  en clair ; clés API privées référencées par nom uniquement.
- **Réseau** : aucun `fetch`, URL, WebSocket ou import réseau dans `src/` ;
  les API publiques/privées sont des contrats purs désactivés.
- **Broker / ordres** : aucun SDK broker, aucune primitive d'ordre.
- **Live / automatisation** : aucun timer, cron, worker, `Date.now()`,
  `Math.random()` dans `src/` ; `executionAllowed: false` littéral partout.
- **Auth** : PIN hashé (SHA-256 + sel), rate limiting 5/min, session en
  mémoire, rôles filtrés côté logique.

## 4. Conclusion

| Axe | Verdict |
|---|---|
| CVE | ✅ aucune vulnérabilité signalée |
| Licences | ✅ toutes permissives, aucun copyleft |
| Sécurité | ✅ scans garde-fous verts, aucun secret, aucun réseau non autorisé |

Aucun correctif requis. Limites acceptées : attestation ponctuelle
(licences/CVE), non re-vérifiée en continu ; licences lues depuis
`node_modules` (résolutions locales).
