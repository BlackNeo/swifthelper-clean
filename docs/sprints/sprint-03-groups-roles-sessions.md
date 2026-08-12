# Sprint 03 — Groupes, rôles, permissions et sessions

**Projet :** SwiftHelper Clean
**Version cible :** `v0.1.3`
**Branche obligatoire :** `main`
**Statut :** implémentation locale du démonstrateur réalisée ; validation technique en cours

## 1. Objectif

Implémenter une première fondation locale, typée, lisible et testable pour les groupes, membres, rôles, permissions et sessions de démonstration.

Cette étape ne constitue pas une application métier complète. Elle ne crée aucune authentification réelle, aucune persistance Supabase définitive, aucun compte réel et aucune capacité financière.

L’architecture observée au démarrage est une fondation React + TypeScript strict + Vite + Bun avec Supabase Cloud optionnel. Aucun modèle de groupe, rôle, permission, membre ou session n’existe actuellement dans le dépôt.

## 2. Périmètre inclus

Le modèle fonctionnel a été validé par le Product Conceptor. Le périmètre implémenté reste strictement local et fictif :

- types locaux pour les groupes, membres, rôles, permissions et sessions ;
- fixtures locales explicitement fictives ;
- fonction pure et centralisée d’évaluation des permissions ;
- présentation technique minimale des groupes, membres, rôles, permissions calculées et sessions ;
- vérifications ciblées Bun, sans nouveau framework de test ;
- fonctionnement sans Supabase et sans authentification réelle ;
- documentation des décisions, limites, tests et restauration.

Aucune fonctionnalité backend, provider, financière ou d’automatisation n’est codée. Les questions de sécurité de production restent hors périmètre de ce démonstrateur local.

## 3. Périmètre exclu

Sont exclus de Sprint 03 :

- authentification réelle ou gestion de comptes ;
- persistance Supabase définitive ou migration Supabase ;
- données de production, données personnelles réelles ou utilisateurs réels ;
- trading, exchange, ordre, stratégie, portefeuille ou signal ;
- Machine Learner, scheduler, worker, notification, export nocturne ou automatisation ;
- Convex, backend local ou architecture parallèle ;
- session d’authentification, session exchange, session de trading ou session ML active ;
- secret, fichier `.env`, clé API ou vraie URL Supabase ;
- sécurité backend de production. Le contrôle local préparatoire ne remplace pas une autorisation serveur.
- God mode système ;
- tout provider, notamment OKX et Binance.

## 4. Modèle des entités

### Groupe — modèle local validé

Le type minimal proposé est :

```ts
type Group = {
  groupId: string
  name: string
  description?: string
  ownerId: string
  createdAt: string
  updatedAt: string
  status: 'active' | 'archived'
}
```

Contraintes explicitement demandées pour le modèle :

- un groupe possède un propriétaire ;
- un membre appartient à un groupe via une relation explicite ;
- le rôle est attribué dans le contexte du groupe ;
- une permission est évaluée dans le contexte du groupe ;
- aucune suppression définitive n’est créée à ce stade ;
- les groupes de l’interface sont fictifs et locaux.

Chaque groupe possède exactement un owner. Un groupe peut avoir plusieurs admin. Seul le owner peut archiver ou restaurer ; l’archivage est réversible, bloque les nouvelles sessions et conserve une lecture seule.

### Membre — relation locale validée

```ts
type GroupMembership = {
  groupId: string
  memberId: string
  role: GroupRole
  joinedAt: string
  status: 'active' | 'suspended' | 'removed'
}
```

Les membres sont des fixtures locales sans email, compte réel, identifiant réel ni donnée personnelle inutile. Les identifiants validés sont `userId` pour l’utilisateur, `membershipId` pour la relation et `groupId` pour le groupe. Un utilisateur peut appartenir à plusieurs groupes et chaque appartenance porte son propre rôle.

### Session — session de démonstration ou de test uniquement

```ts
type DemoSession = {
  id: string
  groupId?: string
  startedAt: string
  endedAt?: string
  mode: 'demo' | 'test' | 'observe'
  status: 'active' | 'closed' | 'blocked'
  createdBy: string
  metadata: Record<string, string>
}
```

Les sessions restent locales ou en mémoire pour ce sprint. `metadata` doit rester minimale et non sensible. Aucun renouvellement de token, cookie de production, expiration de sécurité réelle ou persistance métier ne sera ajouté.

## 5. Rôles de groupe

Les rôles de groupe validés et implémentés dans le démonstrateur local sont les suivants. Aucun rôle implicite, historique ou supplémentaire ne doit être ajouté.

Rôles de groupe :

- `owner`
- `admin`
- `moderator`
- `member`
- `viewer`

Hiérarchie de groupe explicitement fournie pour cette spécification :

`owner > admin > moderator > member > viewer`

Cette hiérarchie ne vaut que dans le contexte des groupes. Elle ne constitue pas une matrice de permissions complète et ne permet pas de déduire les droits détaillés.

| Rôle | Portée | Lecture | Écriture | Administration | Inviter | Retirer | Paramètres | Visibilité | Limites |
|---|---|---|---|---|---|---|---|---|---|
| `owner` | groupe | toutes les données | groupe, paramètres | toutes les permissions | oui | oui, hors owner | lecture/écriture | complète | transfert de propriété explicite |
| `admin` | groupe | toutes les données | groupe, sessions | membres et rôles inférieurs | oui | oui, hors owner/admin | lecture/écriture | complète | ne peut pas retirer owner/admin |
| `moderator` | groupe | groupe, membres, rôles, sessions, paramètres | état des sessions | blocage de session | non | non | lecture seule | opérationnelle | raison obligatoire pour bloquer |
| `member` | groupe | groupe, membres, rôles, sessions | sessions créées | non | non | non | aucune | opérationnelle | peut fermer ses sessions |
| `viewer` | groupe | groupe, membres, rôles, sessions | aucune | non | non | non | aucune | lecture seule | aucune session créée |

Le rôle `god` n’appartient pas à cette hiérarchie. Il s’agit d’un rôle système exceptionnel, séparé des groupes, documenté à la section 13 et non implémenté dans Sprint 03. Les rôles `superadmin`, `master`, `premium` et tout autre rôle historique restent exclus sans validation explicite.

La hiérarchie et la matrice rôle → permission sont validées et utilisées par la fonction pure `canAccess`. Les restrictions contextuelles restent appliquées par cette fonction, notamment pour les cibles de rôle, les membres protégés et le créateur de session.

## 6. Permissions validées

La liste suivante est validée et implémentée, sans permission métier :

- `group.view`
- `group.update`
- `group.archive`
- `group.restore`
- `member.view`
- `member.invite`
- `member.remove`
- `role.view`
- `role.assign`
- `session.view`
- `session.create`
- `session.close`
- `settings.view`
- `settings.update`

Aucune permission `group.delete` n’est créée. `group.archive` et `group.restore` sont les seules opérations d’archivage ; elles sont réservées au owner et l’archivage est réversible.

La matrice rôle → permission validée est séparée des composants d’interface et évaluée par une fonction pure centralisée :

```ts
canAccess(role, permission, context)
```

Cette fonction ne dépend ni de React, ni de l’interface, ni de Supabase, ni d’un exchange. Elle retourne un résultat déterministe selon le rôle et le contexte du groupe ou de la session.

## 7. Règles d’appartenance

Règles de structure retenues pour la spécification :

- l’appartenance est une relation explicite entre un groupe et un membre fictif ;
- le rôle est porté par cette appartenance et non par une identité globale ;
- l’évaluation d’une permission se fait dans le contexte d’un groupe ;
- les fixtures n’utilisent aucune donnée réelle ;
- aucune donnée n’est persistée dans Supabase.

Règles validées et implémentées :

- les rôles sont propres à chaque groupe ;
- un utilisateur peut appartenir à plusieurs groupes ;
- chaque appartenance possède son propre rôle ;
- un groupe possède exactement un owner et peut avoir plusieurs admin ;
- un membre ne peut pas modifier son propre rôle ;
- seul le owner peut transférer la propriété ;
- seul le owner peut archiver ou restaurer ;
- un admin ne peut pas retirer owner ou admin ;
- `role.assign` ne cible que les rôles inférieurs ;
- un groupe archivé reste consultable en lecture seule et n’accepte pas de nouvelle session.

## 8. Modèle des sessions

Dans Sprint 03, « session » signifie exclusivement une session locale de démonstration ou de test.

Modes autorisés par le périmètre fourni :

- `demo`
- `test`
- `observe`

Statuts autorisés par le périmètre fourni :

- `active`
- `closed`
- `blocked`

Scénarios couverts par les fixtures et les fonctions locales :

- créer une session `demo` ;
- créer une session `test` ;
- créer une session `observe` ;
- fermer une session active ;
- bloquer une session ;
- vérifier qu’une session fermée ou bloquée n’est pas présentée comme active.

Les transitions autorisées sont `active → closed` et `active → blocked`. `closed` et `blocked` sont finaux. Le blocage exige une raison. Le owner, admin, moderator et créateur de session peuvent fermer selon le contrôle d’accès validé ; owner, admin et moderator peuvent bloquer avec raison. Le mode `observe` est en lecture seule, sans décision financière, ordre, exchange, scheduler, worker, patch ML ou automatisation. Aucune session d’authentification, financière ou persistante ne sera créée.

## 9. Scénarios de test

Les scénarios suivants ont été vérifiés par une matrice Bun ciblée sur les fonctions pures :

1. créer un groupe fictif ;
2. vérifier la présence d’un propriétaire ;
3. ajouter un membre fictif ;
4. attribuer un rôle validé ;
5. accepter une permission validée ;
6. refuser une permission validée ;
7. vérifier la séparation des permissions par groupe ;
8. créer une session `demo` ;
9. créer une session `test` ;
10. fermer une session ;
11. bloquer une session ;
12. confirmer l’absence de données réelles ;
13. confirmer le fonctionnement sans Supabase ;
14. confirmer l’absence d’authentification réelle ;
15. confirmer l’absence de trading.

Aucune infrastructure de test dédiée n’existe dans le dépôt. Aucun framework ni aucune dépendance de test n’a été ajouté. La vérification ciblée Bun confirme les permissions autorisées/refusées, la séparation par groupe, les transitions terminales, la raison obligatoire du blocage et l’absence de création de session sur un groupe archivé.

## 10. Questions bloquantes

Les décisions fonctionnelles fournies par le Product Conceptor sont intégrées. Il ne reste aucune question bloquante pour l’implémentation locale du démonstrateur Sprint 03.

Restent hors implémentation et hors décision de ce sprint :

- le rôle système `god` ;
- la sélection d’un provider actif ;
- toute connexion OKX ou Binance ;
- toute persistance ou authentification de production.

Ces éléments restent régis par la roadmap et ne doivent pas être déduits du modèle local.

## 11. Critères d’acceptation

La spécification et l’implémentation locale satisfont les critères suivants :

- les modèles Group, GroupMembership et DemoSession sont documentés et typés ;
- les cinq rôles de groupe, leur hiérarchie et leur matrice de permissions sont documentés ;
- le God mode est séparé de la hiérarchie des groupes et marqué futur ;
- les permissions validées sont centralisées dans `canAccess` ;
- les règles d’appartenance et les transitions de session validées sont couvertes ;
- les providers OKX et Binance sont documentés comme futurs et non implémentés ;
- la règle d’un seul provider actif est documentée pour le Sprint 08 ;
- le périmètre exclut authentification réelle, persistance définitive, trading et automatisation ;
- aucune fonctionnalité provider, God mode ou trading n’est présentée comme implémentée.

L’implémentation réalisée ajoute uniquement des fixtures fictives, un contrôle d’accès pur, des transitions locales et leur vérification ciblée.

## 12. Risques et restauration

### Risques

- modifier la matrice validée sans nouvelle décision ;
- transformer un contrôle d’interface en sécurité de production ;
- introduire une persistance ou une authentification non demandée ;
- confondre session de démonstration et session réelle ;
- ajouter indirectement une permission liée au trading, au ML ou à l’automatisation ;
- présenter une fixture comme un utilisateur réel ;
- confondre le God mode système avec un rôle de groupe ;
- activer plusieurs providers ou exposer une clé provider.

### Restauration

Avant toute implémentation, le point de restauration est le tag `v0.1.2` sur `main` :

`f54da8e7ab29fdb8b48233b13bae6638b0711279`

La restauration de Sprint 03 devra revenir à ce tag, supprimer uniquement les fichiers du sprint après confirmation, et retrouver :

- la fondation React + TypeScript strict + Vite + Bun ;
- le statut Supabase optionnel ;
- aucun groupe, rôle, permission ou session ;
- aucune persistance métier ;
- aucune authentification réelle ;
- aucun God mode implémenté ;
- aucun provider implémenté ;
- aucun trading, exchange, Machine Learner, scheduler, worker ou automatisation.

Aucun commit, tag, stage, push ou déploiement n’est effectué pendant cette phase de développement.

## 13. God mode système

Le `god` est un rôle système exceptionnel, séparé des rôles de groupe. Il n’est pas une position dans la hiérarchie `owner > admin > moderator > member > viewer` et n’est pas implémenté dans Sprint 03.

Capacités éventuellement autorisées, à spécifier au Sprint 10 :

- consulter l’état global de l’infrastructure ;
- consulter les journaux d’audit ;
- gérer les verrous système ;
- activer un mode maintenance ;
- gérer des paramètres de sécurité globaux ;
- restaurer une configuration validée ;
- désactiver une fonctionnalité en urgence.

Limites absolues :

- exécuter directement un ordre ;
- contourner le kill switch ;
- désactiver silencieusement le moteur de risque ;
- lire une clé API en clair ;
- supprimer les journaux d’audit ou une preuve d’action ;
- s’auto-attribuer silencieusement une permission ;
- activer seul le trading réel ;
- contourner une confirmation humaine.

Le God mode sera spécifié au Sprint 10, sécurisé et audité au Sprint 14, puis soumis aux contrôles de Go/No-Go avant toute décision liée à `v1.0.0`. Cette documentation ne crée ni rôle système, ni compte privilégié, ni capacité d’administration réelle.

## 14. Providers candidats futurs

Les providers candidats sont :

- OKX ;
- Binance.

Ils ne sont ni intégrés ni sélectionnés dans Sprint 03. Leur étude commence au Sprint 08 (`v0.3.0`) et devra commencer par :

- une abstraction provider ;
- la lecture seule ;
- les données de marché ;
- le contrôle de fraîcheur ;
- la gestion des erreurs ;
- la vérification des permissions ;
- l’absence d’ordre et de trading.

Un seul provider peut être actif à la fois. Les autres providers restent désactivés. Bitpanda, Coinbase et tout autre provider restent hors périmètre jusqu’à validation explicite.

Aucune clé provider ne sera stockée dans Git, exposée au frontend ou inscrite dans cette documentation. Les secrets devront rester dans un environnement sécurisé, être limités par permissions et pouvoir être révoqués et renouvelés.

Le démarrage provider ne pourra pas précéder le Sprint 08. Aucun provider n’est utilisé par les groupes, rôles, permissions ou sessions de Sprint 03.

## 15. Implémentation et vérifications

Fichiers applicatifs ajoutés ou modifiés :

- `src/domain/roles.ts` : rôles et hiérarchie ;
- `src/domain/permissions.ts` : permissions validées ;
- `src/domain/groups.ts` : groupes et appartenances ;
- `src/domain/sessions.ts` : sessions et transitions finales ;
- `src/data/demo-groups.ts` : fixtures fictives ;
- `src/lib/access-control.ts` : contrôle d’accès pur et centralisé ;
- `src/App.tsx` : affichage technique ;
- `src/styles.css` : présentation du démonstrateur.

Vérifications réalisées :

- `bun install --frozen-lockfile` : réussi, aucune modification de dépendance ;
- `bun run build` : réussi, 76 modules transformés ;
- `bun run lint` : réussi ;
- `bun tsc -b --noEmit` : réussi ;
- matrice Bun ciblée du domaine et du contrôle d’accès : réussie ;
- preview Freebuff : `running`, `listening`, HTTP `200`, port `5173`, binding `0.0.0.0` ;
- aucune infrastructure de test ni dépendance ajoutée ;
- aucune donnée réelle, aucun secret, aucun provider et aucune logique financière.

La préparation de fermeture v0.1.3 reste soumise à confirmation utilisateur.
