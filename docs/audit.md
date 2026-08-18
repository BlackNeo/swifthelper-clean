# Page d'audit et de sécurité — v1.0.0 (Phase 1)

## Périmètre

- `src/pages/AuditPage.tsx` : page publique d'audit.
- `src/lib/audit.ts` : données pures (rapports, statut de conformité).

## Statut de conformité

`audit en cours` — reflet factuel de l'état du dépôt :

- reproductibilité (déterminisme, build) : vérifiée localement ;
- scans anti-secrets et anti-réseau : vérifiés (rc-guardrails) ;
- licences et CVE : en attente (audit réseau requis, non autorisé) ;
- pentest applicatif : non réalisé.

## Accès

Publique (lecture seule). Aucun secret, aucune clé ni aucune donnée réelle n'est exposé.
