# Landing page publique — v1.0.0 (Phase 1)

## Périmètre

- `src/pages/LandingPage.tsx` : page d'accueil publique.
- `src/lib/landing.ts` : données pures (features, pricing).

## Sections

- Héros : présentation du SaaS quant Swift Helper.
- Fonctionnalités : déterminisme, garde-fous, paper-trading, reproductibilité.
- Pricing : gratuit / pro / groupe-entreprise (God Mode non affiché, interne).
- Documentation publique : audit, auth, rôles.
- Footer : audit, connexion.

## Confidentialité

La landing page ne révèle jamais le cœur de stratégie : aucun nom interne de
module d'analyse/sélection/risque, aucun indicateur (Sharpe, drawdown, régime),
aucun accès à `docs/god-mode.md`.

## Routage

- `/` → LandingPage (publique).
- `/login` → LoginPage (authentification).
- `/dashboard` → dashboard par rôle (authentifié).
- `/audit` → AuditPage (publique).
