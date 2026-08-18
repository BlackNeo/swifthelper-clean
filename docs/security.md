# Sécurité des API — v1.0.0 (Phase 2)

## Principes

1. **Aucun secret dans le code** : les clés privées sont attendues dans des
   variables d'environnement (`PRIVATE_API_*`), jamais en clair.
2. **Aucun appel réseau en test** : les tests utilisent uniquement les contrats
   purs (`src/lib/api-public.ts`, `src/lib/api-private.ts`).
3. **Aucun ordre en v1.0.0** : paper-trading uniquement, `executionAllowed: false`.
4. **Kill-switch et Risk/veto souverains** : aucune activation ne contourne ces garde-fous.
5. **Moindre privilège** : God Mode seul consulte la configuration des API privées.

## API publiques

- Lecture seule de constantes de marché (prix, volumes, indicateurs).
- Désactivées en v1.0.0 ; aucune clé requise.
- Filtrage par rôle côté logique.

## API privées

- Réservées à l'exécution d'ordres en live, désactivées en v1.0.0.
- Clés dans des variables d'environnement ; seuls les noms sont référencés.
- Activation future : environnement live dédié, garde-fous explicites, secrets
  manager, autorisation réseau distincte.

## Garde-fous permanents

- Aucun réseau runtime, aucun live/broker/ordre.
- Scheduler/worker/notifications/exports désactivés.
- ML non décisionnel (disabled/shadow).
- `executionAllowed: false`, kill-switch/Risk/veto souverains.
- `isolate/` exclu.
