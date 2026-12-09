/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// The spec asks for focus outlines with at least 3:1 contrast in both themes.
const MIN_FOCUS_RING_CONTRAST = 3
// Vitest runs from the project root; under jsdom, import.meta.url isn't a file URL.
const SRC_DIR = resolve('src')
const css = readFileSync(join(SRC_DIR, 'index.css'), 'utf8')

function themeColors(selector: string): Map<string, string> {
  const block = css.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
  return new Map([...block.matchAll(/--nt-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(([, name = '', hex = '']) => [name, hex]))
}

function relativeLuminance(hex: string): number {
  const channels = (hex.slice(1).match(/../g) ?? []).map((pair) => {
    const value = parseInt(pair, 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const [red = 0, green = 0, blue = 0] = channels
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05)
}

describe('focus ring', () => {
  const ringVariable = css.match(/--color-ring:\s*var\(--nt-([\w-]+)\)/)?.[1]

  it.each([
    ['light', ':root'],
    ['dark', '\\.dark'],
  ])('stands out at 3:1 or more against the page and panels in the %s theme', (_theme, selector) => {
    const colors = themeColors(selector)
    const ring = colors.get(ringVariable ?? '') ?? ''
    expect(ring).toMatch(/^#/)
    for (const surface of ['bg', 'panel']) {
      expect(contrast(ring, colors.get(surface) ?? '')).toBeGreaterThanOrEqual(MIN_FOCUS_RING_CONTRAST)
    }
  })

  it('is what every component outlines with', () => {
    const offenders = readdirSync(SRC_DIR, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.tsx'))
      .filter((file) => readFileSync(join(SRC_DIR, file), 'utf8').includes('outline-focus'))
    expect(offenders).toEqual([])
  })
})
