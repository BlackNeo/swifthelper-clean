import { describe, expect, test } from 'bun:test'
import { getMetricsForRole, metrics } from '../src/lib/metrics'

describe('Métriques SaaS — filtrage par rôle', () => {
  test('viewer ne voit que la performance globale, masquée', () => {
    const visible = getMetricsForRole('viewer')
    expect(visible.map((metric) => metric.id)).toEqual(['performance'])
    expect(visible[0].masked).toBe(true)
  })

  test('trader voit performance + pnl + exposition, masqués', () => {
    const visible = getMetricsForRole('trader')
    expect(visible.map((metric) => metric.id)).toEqual(['performance', 'pnl', 'exposure'])
    expect(visible.every((metric) => metric.masked)).toBe(true)
  })

  test('admin voit les métriques admin+ (masquées)', () => {
    const visible = getMetricsForRole('admin')
    expect(visible.map((metric) => metric.id)).toEqual(['performance', 'pnl', 'exposure', 'equity'])
    expect(visible.every((metric) => metric.masked)).toBe(true)
  })

  test('god_mode voit toutes les métriques en valeurs exactes', () => {
    const visible = getMetricsForRole('god_mode')
    expect(visible.map((metric) => metric.id)).toEqual([
      'performance',
      'pnl',
      'exposure',
      'equity',
      'drawdown',
      'sharpe',
    ])
    expect(visible.every((metric) => !metric.masked)).toBe(true)
  })

  test('getMetricsForRole ne mute pas la source', () => {
    const before = JSON.stringify(metrics)
    getMetricsForRole('god_mode')
    getMetricsForRole('viewer')
    expect(JSON.stringify(metrics)).toBe(before)
  })
})
