// Validation des exports (pure, déterministe).
// Schéma et lignes sont validés avant génération ; aucune donnée sensible
// (secret, clé, email, identifiant brut) n'est autorisée.

import { containsSensitiveData, isSensitiveKey } from '../notifications/validation'
import type { ExportRow, ExportSchema } from './types'

export type ExportValidationIssue = {
  code: string
  message: string
  field: string
}

function issue(code: string, message: string, field: string): ExportValidationIssue {
  return { code, message, field }
}

export function validateExportSchema(schema: ExportSchema): ExportValidationIssue[] {
  const issues: ExportValidationIssue[] = []

  if (!schema.name.trim()) {
    issues.push(issue('missing-name', 'Nom de schéma requis.', 'name'))
  }
  if (!schema.version.trim()) {
    issues.push(issue('missing-version', 'Version de schéma requise.', 'version'))
  }
  if (schema.columns.length === 0) {
    issues.push(issue('empty-columns', 'Au moins une colonne agrégée est requise.', 'columns'))
  }

  const seen = new Set<string>()
  for (const column of schema.columns) {
    if (!column.trim()) {
      issues.push(issue('empty-column', 'Nom de colonne vide.', 'columns'))
    } else if (isSensitiveKey(column)) {
      issues.push(issue('sensitive-column', 'Colonne portant un nom sensible (secret, clé, email, identifiant brut).', 'columns'))
    } else if (seen.has(column)) {
      issues.push(issue('duplicate-column', 'Colonne en double.', 'columns'))
    }
    seen.add(column)
  }

  return issues
}

export function validateExportRows(
  schema: ExportSchema,
  rows: readonly ExportRow[],
): ExportValidationIssue[] {
  const issues: ExportValidationIssue[] = []
  const allowedColumns = new Set(schema.columns)

  rows.forEach((row, index) => {
    for (const key of Object.keys(row)) {
      if (!allowedColumns.has(key)) {
        issues.push(issue('unknown-column', `Colonne inconnue "${key}".`, `rows[${index}].${key}`))
      }
    }
    for (const [key, value] of Object.entries(row)) {
      if (typeof value === 'number' && !Number.isFinite(value)) {
        issues.push(issue('non-finite-value', `Valeur non finie pour "${key}".`, `rows[${index}].${key}`))
      }
      if (containsSensitiveData(value)) {
        issues.push(issue('sensitive-value', `Valeur sensible pour "${key}".`, `rows[${index}].${key}`))
      }
    }
  })

  return issues
}
