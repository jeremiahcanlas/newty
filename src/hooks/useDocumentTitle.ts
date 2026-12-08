import { useEffect } from 'react'

/** Keeps the browser tab title in sync, so the countdown shows in the tab strip. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title
  }, [title])
}
