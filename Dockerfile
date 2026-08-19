# Dockerfile — SwiftHelper-clean, v1.0.0 (correctif production).
#
# Multi-stage : l'étape build produit dist/ avec Bun (installation gelée,
# --frozen-lockfile, conformément à la politique de dépendances Sprint 19) ;
# l'étape runtime ne contient QUE les artefacts statiques (dist/) et le
# serveur de production natif Bun (server.ts, zéro dépendance). Aucun
# `bun run preview`, aucun `bun run dev`, aucun node_modules au runtime :
# l'application est servie par un serveur HTTP statique dédié avec fallback
# SPA. Aucun réseau sortant, aucun live, aucune clé API, aucun secret intégré.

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

# Artefacts statiques + serveur de production natif Bun.
COPY --from=build /app/dist ./dist
COPY server.ts ./

ENV NODE_ENV=production
ENV PORT=4173

EXPOSE 4173

# Serveur statique de production (Bun natif, fallback SPA) — voir server.ts.
CMD ["bun", "server.ts"]
