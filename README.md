# SwiftHelper Clean

Base propre de SwiftHelper pour Freebuff.

## Stack

- React
- TypeScript
- Vite
- Bun
- Supabase Cloud optionnel

## Commandes Freebuff

```bash
bun install --frozen-lockfile
bun run dev -- --host 0.0.0.0
bun run build
```

## Variables d'environnement

Copier `.env.example` dans la configuration d'environnement de Freebuff et renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` uniquement après création du projet Supabase.

L'application démarre volontairement sans Supabase et affiche clairement son statut. Aucun secret ne doit être commité.

## Périmètre initial

Cette base ne contient aucune logique de trading, aucun scheduler, aucun worker, aucune notification et aucune automatisation.
