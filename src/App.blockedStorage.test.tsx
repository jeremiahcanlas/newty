import { render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.restoreAllMocks()
})

test('renders when reading window.localStorage itself throws', async () => {
  // Chrome with site data blocked throws on the property, not only on getItem.
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Access is denied.', 'SecurityError')
  })
  // Imported after the spy: the stores pick their storage when their modules load.
  const { default: App } = await import('./App')
  render(<App />)
  expect(screen.getByText('newty')).toBeInTheDocument()
})
