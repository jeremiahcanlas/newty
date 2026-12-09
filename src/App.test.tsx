import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { resetStores } from './test/resetStores'

beforeEach(resetStores)

afterEach(() => {
  vi.restoreAllMocks()
})

test('shows the newty wordmark', () => {
  render(<App />)
  expect(screen.getByText('newty')).toBeInTheDocument()
})

test('still renders when the browser blocks site data', () => {
  // Chrome throws on any storage access when a person blocks site data.
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('The operation is insecure.', 'SecurityError')
  })
  render(<App />)
  expect(screen.getByText('newty')).toBeInTheDocument()
})
