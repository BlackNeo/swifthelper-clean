import { describe, expect, test } from 'bun:test'
import { calibrationSuggestions, getCalibrationSuggestions } from '../src/lib/calibration'

describe('Calibrage machine — God Mode', () => {
  test('cinq suggestions de calibrage', () => {
    expect(calibrationSuggestions.map((s) => s.id)).toEqual([
      'max-risk',
      'max-drawdown',
      'daily-loss',
      'pairs',
      'orders',
    ])
  })

  test('God Mode seul reçoit les suggestions', () => {
    expect(getCalibrationSuggestions('god_mode').length).toBe(calibrationSuggestions.length)
    expect(getCalibrationSuggestions('super_admin')).toEqual([])
    expect(getCalibrationSuggestions('pro')).toEqual([])
    expect(getCalibrationSuggestions('viewer')).toEqual([])
  })
})
