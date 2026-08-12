# SwiftHelper Clean V1 — Audit Sprint 01

**Date de l’audit :** 11 août 2026
**Branche auditée :** `main`
**Périmètre :** état réellement présent dans le dépôt, vérification de la base sans Supabase et préparation documentaire de la transition depuis les premiers tests SwiftYoGi.

## Conclusion courte

La base observée est une application frontend minimale React + TypeScript strict + Vite, installée avec Bun. Supabase Cloud est présent uniquement comme intégration client optionnelle. La base compile sans nécessiter de variables Supabase et le preview Freebuff est prêt.

Aucun document, fichier ou trace explicite de **SwiftYoGi** ou des premiers tests associés n’a été retrouvé dans le dépôt inspecté. La transition historique ne peut donc pas être déduite de manière fiable. Toute décision de migration ou de conservation doit attendre une référence documentaire ou un commit fourni par l’utilisateur.

Aucune fonctionnalité métier, aucun backend local, aucun worker, aucun scheduler et aucune logique de trading n’a été ajouté ou retrouvé.

## 1. État initial observé

- Le dépôt est positionné sur la branche `main`.
- La version déclarée dans `package.json` est `0.1.0`.
- La stack déclarée et réellement utilisée est :
  - React `18.3.1` ;
  - TypeScript en mode strict ;
  - Vite `6.x` ;
  - Bun ;
  - Supabase Cloud optionnel via `@supabase/supabase-js`.
- Le point d’entrée est `src/main.tsx`, qui monte `App` et importe `src/styles.css`.
- L’application rend une page de fondation SwiftHelper avec un indicateur d’état Supabase.
- Le build est statique et produit `dist/`.
- `node_modules/` et `dist/` sont des artefacts locaux ignorés par `.gitignore` ; ils ne font pas partie des sources auditables.
- Aucun changement de stack n’a été effectué pendant cet audit.

## 2. Fichiers réellement présents

Arborescence source observée avant l’ajout du présent document :

```text
.env.example
.gitignore
README.md
bun.lock
index.html
package.json
public/favicon.svg
src/App.tsx
src/lib/supabase.ts
src/main.tsx
src/styles.css
src/vite-env.d.ts
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

Documentation ajoutée par ce sprint :

```text
docs/sprints/sprint-01-audit.md
```

Fichiers et répertoires non retrouvés :

- aucun répertoire `docs/` historique contenant SwiftYoGi avant cet audit ;
- aucun fichier de test identifié ;
- aucun fichier Convex ou backend local ;
- aucun worker ou scheduler ;
- aucun module de trading ;
- aucun script de migration ou d’automatisation métier.

## 3. Supabase optionnel et fonctionnement sans configuration (constat initial)

Les variables documentées sont uniquement :

- `VITE_SUPABASE_URL` ;
- `VITE_SUPABASE_ANON_KEY`.

Constats précis :

- `.env.example` contient ces deux noms sans valeur réelle.
- `src/vite-env.d.ts` les déclare optionnelles avec `?`.
- `src/lib/supabase.ts` ne crée le client Supabase que si les deux valeurs sont présentes :

  ```ts
  url && anonKey ? createClient(url, anonKey) : null
  ```

- `src/App.tsx` utilise uniquement la présence du client pour afficher `Supabase configuré` ou `Backend Supabase non configuré`.
- Aucun secret ou valeur d’environnement réelle n’a été ajouté.
- Aucun accès à une base, aucun schéma Supabase et aucune authentification n’est implémenté dans cette base.

Le build a été exécuté avec les deux variables explicitement retirées de l’environnement du processus. Il a réussi, ce qui confirme que la compilation ne les exige pas. Le code source confirme également le chemin de fonctionnement sans client Supabase ; aucune valeur réelle n’a été lue ni imprimée pendant l’audit.

## 4. Commandes vérifiées

### Installation

```bash
bun install --frozen-lockfile
```

**Résultat :** réussite. Bun a vérifié les dépendances verrouillées sans modification (`81 installs`, aucune modification de lockfile).

### Build

```bash
env -u VITE_SUPABASE_URL -u VITE_SUPABASE_ANON_KEY bun run build
```

**Résultat :** réussite.

- `tsc -b` passe en TypeScript strict.
- Vite transforme 71 modules.
- Le build statique est produit dans `dist/`.

La commande documentée pour le build reste :

```bash
bun run build
```

### Dev / preview

Commande configurée :

```bash
bun run dev -- --host 0.0.0.0
```

Le serveur a été lancé et vérifié via le runner Freebuff géré, sans démarrer un serveur Vite directement depuis le terminal. Le preview est prêt sur le port `5173`, avec écoute confirmée et binding `0.0.0.0`.

Aucune référence applicative ou de configuration à `127.0.0.1` ou `localhost` n’a été retrouvée. Vite affiche néanmoins `http://localhost:5173/` comme URL locale informative dans ses logs ; le runner Freebuff confirme l’écoute réseau via `--host 0.0.0.0` et le preview est prêt.

## 5. Éléments SwiftYoGi retrouvés

**Aucun élément documenté retrouvé.**

La recherche ciblée dans les fichiers présents n’a pas trouvé :

- le nom `SwiftYoGi` ou une variante documentée ;
- un README ou une note de conception SwiftYoGi ;
- des résultats de premiers tests ;
- une liste de fonctionnalités héritées ;
- un commit ou un script explicitement référencé comme artefact SwiftYoGi dans les fichiers du dépôt.

Le README actuel mentionne uniquement la base SwiftHelper Clean et indique que le périmètre initial ne contient pas de logique de trading, scheduler, worker, notification ou automatisation. Cette mention décrit l’état actuel ; elle ne constitue pas une preuve sur les anciens tests SwiftYoGi.

## 6. Éléments non retrouvés

Les éléments suivants ne peuvent pas être confirmés à partir du dépôt actuel :

- l’objectif exact de SwiftYoGi ;
- les scénarios des premiers tests ;
- les résultats ou critères de réussite de ces tests ;
- les écrans, flux ou données éventuellement expérimentés ;
- les éléments à conserver, migrer ou abandonner ;
- une éventuelle structure Supabase historique ;
- une correspondance entre SwiftYoGi et les composants actuels.

Conformément au périmètre demandé, aucune de ces informations n’est déduite à partir de conventions ou de suppositions.

## 7. Questions nécessitant une validation utilisateur

La transition historique est bloquée jusqu’à clarification sur les points suivants :

1. Quel document, commit, export ou lien interne constitue la référence officielle des premiers tests SwiftYoGi ?
2. Quels scénarios SwiftYoGi doivent être considérés comme tests de référence pour SwiftHelper Clean V1 ?
3. Quels éléments éventuels doivent être conservés, et lesquels doivent explicitement rester abandonnés ?
4. Existe-t-il un schéma, un projet ou des données Supabase historiques à documenter, sans les connecter ni les réintroduire à ce stade ?
5. Quels sont les critères d’acceptation du Sprint 01 au-delà de la validation de cette base frontend minimale ?

Aucune implémentation de transition ne doit commencer avant la réponse à ces questions ou la fourniture des documents manquants.

## 8. Risques de réintroduction de l’ancienne architecture

Les risques à contrôler lors des prochains sprints sont :

- réintroduire Convex ou un autre backend alors que la base actuelle ne contient qu’une intégration Supabase optionnelle ;
- rendre obligatoires les variables Supabase ou ajouter des valeurs réelles dans le dépôt ;
- ajouter un backend local, une dépendance à `127.0.0.1` ou `localhost`, un worker ou un scheduler ;
- réintroduire une logique de trading sans spécification validée ;
- transformer une trace supposée de SwiftYoGi en exigence sans document source ;
- ajouter de la logique métier pendant une phase qui doit rester documentaire et préparatoire.

## 9. Modifications réalisées dans l’audit initial

- Ajout de ce document d’audit uniquement.
- Aucun code applicatif modifié.
- Aucun secret ajouté.
- Aucune variable d’environnement réelle ajoutée.
- Aucune branche créée ; le travail reste sur `main`.

## Blocage déclaré au moment de l’audit initial

La vérification technique de la base est réussie. Au moment de cet audit, la partie historique de la transition SwiftYoGi restait volontairement non conclue, car les documents correspondants étaient absents du dépôt.

## Mise à jour post-audit — validation utilisateur

L’utilisateur a depuis validé les décisions documentaires suivantes :

- SwiftYoGi reste une référence historique non implémentée et non retrouvée ; aucune déduction n’est autorisée.
- Supabase reste optionnel lorsque les deux variables sont exploitables ; une configuration partielle ne doit provoquer aucune connexion.
- Groupes, sessions métier, rôles, démo, observateur, kill switch et Machine Learner restent absents et hors implémentation des Sprints 01 et 02.
- Aucun secret, fichier `.env`, token, clé API ou valeur sensible réelle ne doit être ajouté.
- Le Sprint 02 sera limité à la reproductibilité technique et à sa documentation de tests.

Cette mise à jour ne modifie pas les constats historiques de l’audit et n’autorise ni commit, ni tag, ni publication, ni déploiement.

## Mise à jour Sprint 01 — statut backend Supabase

La fondation technique implémente désormais uniquement une détection centralisée et typée des trois états Supabase :

- `not_configured` lorsque les deux variables sont absentes ou vides ;
- `incomplete` lorsqu’une seule variable est présente, lorsqu’une valeur est vide ou lorsque l’URL n’est pas une URL HTTPS valide ;
- `configured` lorsque les deux variables sont non vides et que l’URL est suffisamment valide pour initialiser le client optionnel.

Fichiers applicatifs modifiés :

- `src/lib/backend-status.ts` : type `BackendStatus` et logique pure centralisée ;
- `src/lib/supabase.ts` : client créé uniquement pour l’état `configured`, sans exposer les valeurs ;
- `src/App.tsx` : affichage des trois messages et rappel qu’aucune fonctionnalité métier n’est active ;
- `src/styles.css` : distinction visuelle des états uniquement.

Aucun appel Supabase, aucune authentification, aucune donnée métier et aucune fonctionnalité SwiftYoGi n’ont été ajoutés. Aucun framework de test ni aucune dépendance n’a été introduit, car aucune infrastructure de test n’existait dans le dépôt.

Les vérifications réalisées après implémentation sont :

- `bun install --frozen-lockfile` ;
- `bun run build` ;
- une matrice Bun de quatre entrées appelant `getBackendStatus` avec des valeurs absentes, partielles et de test non secrètes ;
- `git diff --check`.

Limite connue : le scénario `configured` vérifie uniquement l’initialisation locale du client optionnel ; aucun appel réseau, aucune authentification et aucune donnée métier ne sont réalisés.
