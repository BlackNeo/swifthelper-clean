import type { ControlledDemo } from '../domain/demo-controls'

export const controlledDemo: ControlledDemo = {
  mode: 'demo',
  status: 'ready',
  dataSource: 'synthetic',
  persistence: 'local-only',
  guardrails: [
    {
      id: 'synthetic-data',
      label: 'Données synthétiques',
      status: 'enforced',
      detail: 'Les groupes, sessions et observations sont fictifs et locaux.',
    },
    {
      id: 'read-only-flow',
      label: 'Flux sans écriture externe',
      status: 'enforced',
      detail: 'Aucun appel réseau, provider ou exchange n’est disponible.',
    },
    {
      id: 'observe-only',
      label: 'Observation uniquement',
      status: 'enforced',
      detail: 'Les observations restent descriptives et ne déclenchent aucune décision.',
    },
    {
      id: 'manual-stop',
      label: 'Arrêt manuel',
      status: 'enforced',
      detail: 'Le démonstrateur peut être arrêté depuis l’interface locale.',
    },
    {
      id: 'local-persistence',
      label: 'Aucune persistance métier',
      status: 'enforced',
      detail: 'L’état de démonstration n’est pas envoyé vers Supabase.',
    },
  ],
  inactiveFeatures: [
    {
      id: 'trading',
      label: 'Trading et ordres',
      status: 'inactive',
      detail: 'Aucune exécution ni action financière.',
    },
    {
      id: 'providers',
      label: 'Providers et exchange',
      status: 'inactive',
      detail: 'Aucune connexion de marché.',
    },
    {
      id: 'automation',
      label: 'Scheduler et worker',
      status: 'inactive',
      detail: 'Aucune tâche automatique ou notification.',
    },
    {
      id: 'machine-learner',
      label: 'Machine Learner décisionnel',
      status: 'inactive',
      detail: 'Aucun modèle, entraînement ou décision.',
    },
    {
      id: 'god-mode',
      label: 'God mode',
      status: 'inactive',
      detail: 'Aucun rôle système ni permission exceptionnelle.',
    },
    {
      id: 'authentication',
      label: 'Authentification réelle',
      status: 'inactive',
      detail: 'Les identités restent fictives et locales.',
    },
  ],
}
