import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const styleSource = readFileSync(resolve(__dirname, './style.css'), 'utf8')
const getRuleBody = (selector: string) => {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = styleSource.match(new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`, 'm'))

  return match?.[1] ?? ''
}

describe('style theme tokens', () => {
  it('uses theme variables for the main shell and readable text blocks', () => {
    expect(getRuleBody('.page-shell')).toContain('background: var(--bg);')
    expect(getRuleBody('.lead')).toContain('color: var(--muted);')
    expect(getRuleBody('.inline-tag')).toContain('color: var(--text);')
    expect(getRuleBody('.social-links')).toContain('color: var(--text);')
  })

  it('keeps page content above the theme transition overlay', () => {
    expect(getRuleBody('.page-content')).toContain('z-index: 1;')
    expect(getRuleBody('.theme-transition')).toContain('z-index: 0;')
  })
})
