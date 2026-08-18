import { useEffect, useState } from 'react'
import { getPath } from '../router'

export function usePath(): string {
  const [path, setPath] = useState<string>(getPath)

  useEffect(() => {
    function handleChange() {
      setPath(getPath())
    }
    window.addEventListener('popstate', handleChange)
    return () => window.removeEventListener('popstate', handleChange)
  }, [])

  return path
}
