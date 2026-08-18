# Dockerfile — SwiftHelper-clean, v1.0.0 (Phase 3, bornée).
#
# Multi-stage : l'étape build produit dist/ avec Bun (installation gelée,
# --frozen-lockfile, conformément à la politique de dépendances Sprint 19) ;
# l'étape runtime ne contient que les artefacts statiques servis par Vite
# preview. Aucun réseau runtime, aucun live, aucune clé API.

# --- Étape 1 : build -------------------------------------------------------
FROM oven/bun:1-alpine AS build

WORKDIR /app

# Dépendances d'abord (cache de couche Docker), installation gelée.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Sources puis build statique.
COPY . .
RUN bun run build

# --- Étape 2 : runtime -----------------------------------------------------
FROM oven/bun:1-alpine

WORKDIR /app

# Artefacts statiques uniquement.
COPY --from=build /app/dist ./dist

ENV NODE_ENV=production

EXPOSE 4173

# Vite preview : serveur statique local (aucun process réseau externe).
CMD ["bun", "run", "preview", "--host", "0.0.0.0"]
