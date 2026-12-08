import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App'

test('shows the newty wordmark', () => {
  render(<App />)
  expect(screen.getByText('newty')).toBeInTheDocument()
})
