export type DemoMode = 'demo'
export type DemoRuntimeStatus = 'ready' | 'stopped'
export type GuardrailStatus = 'enforced'
export type InactiveFeatureStatus = 'inactive'

export type DemoGuardrail = {
  id: string
  label: string
  status: GuardrailStatus
  detail: string
}

export type InactiveDemoFeature = {
  id: string
  label: string
  status: InactiveFeatureStatus
  detail: string
}

export type ControlledDemo = {
  mode: DemoMode
  status: DemoRuntimeStatus
  dataSource: 'synthetic'
  persistence: 'local-only'
  guardrails: readonly DemoGuardrail[]
  inactiveFeatures: readonly InactiveDemoFeature[]
}

export function isControlledDemoSafe(demo: ControlledDemo): boolean {
  return (
    // Sprint 16 : le démonstrateur n'est sûr que s'il est explicitement prêt.
    // Toute valeur absente, null, inconnue ou différente de 'ready' est fail-closed.
    demo.status === 'ready' &&
    demo.mode === 'demo' &&
    demo.dataSource === 'synthetic' &&
    demo.persistence === 'local-only' &&
    demo.guardrails.length > 0 &&
    demo.guardrails.every((guardrail) => guardrail.status === 'enforced') &&
    demo.inactiveFeatures.length > 0 &&
    demo.inactiveFeatures.every((feature) => feature.status === 'inactive')
  )
}
