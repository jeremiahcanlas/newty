// First: React DOM reads what this adds as soon as it loads.
import './animationEvent'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no matchMedia. Default to a light system theme with no changes;
// tests that care about the system theme stub their own with vi.stubGlobal.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }),
})

// jsdom has <dialog> and its `open` attribute, but not showModal() or close().
// These stand-ins only toggle `open`. Focus trapping and turning Escape into a
// `cancel` event are the browser's job, so tests fire `cancel` themselves.
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}

afterEach(() => {
  cleanup()
  localStorage.clear()
})
