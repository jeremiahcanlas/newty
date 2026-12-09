import type { ReactNode } from 'react'

/** A key on the keyboard, drawn as a small outlined cap. */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-tick px-1.5 font-sans text-xs text-text">{children}</kbd>
}
