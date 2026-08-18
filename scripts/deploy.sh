#!/usr/bin/env bash
# Déploiement VPS borné — v1.0.0 (Phase 3).
#
# Périmètre : récupération, installation gelée, validation, build et
# redémarrage du service web. Aucune activation réseau runtime, aucun live,
# aucun broker, aucun ordre, aucune clé API utilisée.
#
# Prérequis : Bun installé, dépôt cloné dans $APP_DIR, variables
# d'environnement fournies par l'exploitant (voir docs/env.md).
#
# Usage : sh scripts/deploy.sh   (ou ./scripts/deploy.sh)
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/swifthelper}"
SERVICE_NAME="${SERVICE_NAME:-swifthelper-web}"

echo "→ Déploiement borné : aucune activation live/ordre/réseau runtime."

cd "$APP_DIR"

echo "→ Récupération des changements (fast-forward uniquement)."
git fetch origin
git pull --ff-only origin main

echo "→ Installation gelée (bun.lock = source de vérité)."
bun install --frozen-lockfile

echo "→ Validation locale."
bun tsc -b --noEmit
bun run lint

echo "→ Build statique (dist/)."
bun run build

echo "→ Redémarrage du service web."
if command -v systemctl >/dev/null 2>&1; then
  sudo systemctl restart "$SERVICE_NAME"
  echo "Service $SERVICE_NAME redémarré (vérifiez son état : systemctl status $SERVICE_NAME)."
else
  echo "Aucun systemd détecté : redémarrez le serveur web manuellement."
fi

echo "→ Déploiement terminé. Garde-fous v1.0.0 inchangés : executionAllowed false,"
echo "  kill-switch et Risk/veto souverains, aucune clé privée utilisée."
