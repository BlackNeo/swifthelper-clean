export type BackendStatus =
  | 'not_configured'
  | 'incomplete'
  | 'configured'

type BackendEnvironment = {
  url?: string
  anonKey?: string
}

function hasValue(value?: string) {
  return Boolean(value?.trim())
}

function isValidSupabaseUrl(value: string) {
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' && Boolean(url.hostname)
  } catch {
    return false
  }
}

export function getBackendStatus({ url, anonKey }: BackendEnvironment): BackendStatus {
  const hasUrl = hasValue(url)
  const hasAnonKey = hasValue(anonKey)

  if (!hasUrl && !hasAnonKey) {
    return 'not_configured'
  }

  if (!hasUrl || !hasAnonKey || !isValidSupabaseUrl(url ?? '')) {
    return 'incomplete'
  }

  return 'configured'
}
