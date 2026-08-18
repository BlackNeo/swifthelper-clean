// Sprint 15 — Phase 3 : tests de robustesse du démonstrateur contrôlé.
// isControlledDemoSafe est un prédicat pur : local, déterministe, sans écriture,
// sans réseau et sans horloge. La fixture réelle est la source de vérité.

import { describe, expect, test } from 'bun:test'
import {
  isControlledDemoSafe,
  type ControlledDemo,
  type DemoGuardrail,
  type DemoRuntimeStatus,
  type InactiveDemoFeature,
} from '../src/domain/demo-controls'
import { controlledDemo } from '../src/data/demo-controls'

function demoWith(overrides: Partial<ControlledDemo>): ControlledDemo {
  return { ...controlledDemo, ...overrides }
}

function demoWithGuardrails(guardrails: readonly DemoGuardrail[]): ControlledDemo {
  return { ...controlledDemo, guardrails }
}

function demoWithFeatures(features: readonly InactiveDemoFeature[]): ControlledDemo {
  return { ...controlledDemo, inactiveFeatures: features }
}

describe('Démonstrateur contrôlé — état sûr et déviations', () => {
  test('la fixture réelle est sûre', () => {
    expect(isControlledDemoSafe(controlledDemo)).toBe(true)
  })

  test('la fixture porte exactement 5 garde-fous, tous enforceés', () => {
    expect(controlledDemo.guardrails).toHaveLength(5)
    for (const guardrail of controlledDemo.guardrails) {
      expect(guardrail.status).toBe('enforced')
    }
  })

  test('la fixture porte exactement 6 fonctionnalités, toutes inactives', () => {
    expect(controlledDemo.inactiveFeatures).toHaveLength(6)
    for (const feature of controlledDemo.inactiveFeatures) {
      expect(feature.status).toBe('inactive')
    }
  })

  test('déviation sur mode → non sûr', () => {
    expect(isControlledDemoSafe(demoWith({ mode: 'paper' }))).toBe(false)
  })

  test('déviation sur dataSource → non sûr', () => {
    expect(isControlledDemoSafe(demoWith({ dataSource: 'live' }))).toBe(false)
  })

  test('déviation sur persistence → non sûr', () => {
    expect(isControlledDemoSafe(demoWith({ persistence: 'database' }))).toBe(false)
  })

  test('garde-fous absents → non sûr', () => {
    expect(isControlledDemoSafe(demoWithGuardrails([]))).toBe(false)
  })

  test('un garde-fou non enforceé → non sûr', () => {
    const deviated: DemoGuardrail = { ...controlledDemo.guardrails[0], status: 'pending' }
    expect(isControlledDemoSafe(demoWithGuardrails([deviated]))).toBe(false)
  })

  test('fonctionnalités inactives absentes → non sûr', () => {
    expect(isControlledDemoSafe(demoWithFeatures([]))).toBe(false)
  })

  test('une fonctionnalité non inactive → non sûr', () => {
    const deviated: InactiveDemoFeature = {
      ...controlledDemo.inactiveFeatures[0],
      status: 'active',
    }
    expect(isControlledDemoSafe(demoWithFeatures([deviated]))).toBe(false)
  })

  test('statut ready explicite → sûr', () => {
    expect(isControlledDemoSafe(demoWith({ status: 'ready' }))).toBe(true)
  })

  test('statut stopped → non sûr', () => {
    expect(isControlledDemoSafe(demoWith({ status: 'stopped' }))).toBe(false)
  })

  test('statut absent (via cast) → non sûr', () => {
    const withoutStatus = { ...controlledDemo } as Record<string, unknown>
    delete withoutStatus.status
    expect(isControlledDemoSafe(withoutStatus as unknown as ControlledDemo)).toBe(false)
  })

  test('statut inconnu (via cast) → non sûr', () => {
    expect(isControlledDemoSafe(demoWith({ status: 'paused' as DemoRuntimeStatus }))).toBe(false)
  })
})
