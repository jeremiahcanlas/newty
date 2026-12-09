import { useId } from 'react'
import type { ReactNode } from 'react'

interface SettingsGroupProps {
  title: string
  children: ReactNode
}

/** A titled run of settings rows; the title also names the group for screen readers. */
export function SettingsGroup({ title, children }: SettingsGroupProps) {
  const titleId = useId()

  return (
    <div role="group" aria-labelledby={titleId}>
      <p id={titleId} className="mb-1 text-xs text-muted">
        {title}
      </p>
      {children}
    </div>
  )
}
