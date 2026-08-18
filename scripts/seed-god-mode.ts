// Seed du compte God Mode — déterministe, sans réseau, sans persistance.
//
// Le PIN est lu depuis l'environnement : aucun secret en clair dans ce dépôt.
//   export GOD_MODE_PIN=... && bun scripts/seed-god-mode.ts
//
// Ce script émet le futur enregistrement `users` (hachage compris) en JSON.
// L'insertion réelle dans une table Supabase nécessite une autorisation réseau
// explicite (hors périmètre de la Phase 1 de v1.0.0).

import { hashPin } from '../src/lib/auth'
import { findUser } from '../src/lib/users'

const identifier = process.env.GOD_MODE_IDENTIFIER?.trim() || 'zsd'
const pin = process.env.GOD_MODE_PIN?.trim()

if (!pin) {
  console.error('GOD_MODE_PIN manquant : exportez la variable avant d’exécuter le seed.')
  process.exit(1)
}

if (!/^\d{8}$/.test(pin)) {
  console.error('GOD_MODE_PIN invalide : 8 chiffres attendus.')
  process.exit(1)
}

const user = findUser(identifier)
if (!user) {
  console.error(`Utilisateur inconnu : ${identifier}`)
  process.exit(1)
}

const pinHash = await hashPin(pin)

console.log(
  JSON.stringify(
    { identifier: user.identifier, role: user.role, pinHash },
    null,
    2,
  ),
)
