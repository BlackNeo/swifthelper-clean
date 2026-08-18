import type { ReactNode } from 'react'
import { navigate } from '../router'

type AppLinkProps = {
  to: string
  children: ReactNode
  className?: string
}

export function AppLink({ to, children, className }: AppLinkProps) {
  return (
    <a
      href={to}
      className={className}
      onClick={(event) => {
        event.preventDefault()
        navigate(to)
      }}
    >
      {children}
    </a>
  )
}
