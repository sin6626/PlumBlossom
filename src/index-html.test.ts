import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const htmlSource = readFileSync(resolve(__dirname, '../index.html'), 'utf8')

describe('index html theme bootstrap', () => {
  it('sets the initial data-theme before the app mounts', () => {
    expect(htmlSource).toContain("localStorage.getItem('plum-theme')")
    expect(htmlSource).toContain("window.matchMedia('(prefers-color-scheme: light)')")
    expect(htmlSource).toContain("document.documentElement.dataset.theme = 'light'")
    expect(htmlSource).toContain("document.documentElement.dataset.theme = 'dark'")
  })
})
