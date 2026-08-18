import { describe, expect, test } from 'bun:test'
import {
  getPrivateApiConfig,
  getPrivateApiStatus,
  privateApiConfigs,
  privateApiGuard,
} from '../src/lib/api-private'

describe('API privées — statut et garde-fous', () => {
  test('aucune exécution : statut toujours disabled (live uniquement)', () => {
    expect(getPrivateApiStatus()).toBe('disabled')
  })

  test('executionAllowed reste false', () => {
    expect(privateApiGuard.executionAllowed).toBe(false)
  })

  test('kill-switch actif et Risk/veto souverains', () => {
    expect(privateApiGuard.killSwitchActive).toBe(true)
    expect(privateApiGuard.riskVetoSovereign).toBe(true)
  })

  test('chaque fournisseur porte les mêmes garde-fous', () => {
    for (const config of privateApiConfigs) {
      expect(config.status).toBe('disabled')
      expect(config.guard.executionAllowed).toBe(false)
      expect(config.guard.killSwitchActive).toBe(true)
      expect(config.guard.riskVetoSovereign).toBe(true)
    }
  })
})

describe('API privées — accès par rôle', () => {
  test('god_mode seul peut consulter la configuration', () => {
    expect(getPrivateApiConfig('god_mode').length).toBe(privateApiConfigs.length)
  })

  test('super_admin, admin, pro, trader et viewer ne reçoivent aucune configuration', () => {
    expect(getPrivateApiConfig('super_admin')).toEqual([])
    expect(getPrivateApiConfig('admin')).toEqual([])
    expect(getPrivateApiConfig('pro')).toEqual([])
    expect(getPrivateApiConfig('trader')).toEqual([])
    expect(getPrivateApiConfig('viewer')).toEqual([])
  })
})

describe('API privées — clés par environnement', () => {
  test('seuls les noms de variables sont exposés, jamais de valeur', () => {
    for (const config of privateApiConfigs) {
      expect(config.keyEnvVars.length).toBeGreaterThan(0)
      for (const envVar of config.keyEnvVars) {
        expect(envVar).toMatch(/^PRIVATE_API_[A-Z_]+$/)
      }
    }
  })
})
