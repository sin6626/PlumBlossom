/**
 * style.css 主题令牌测试。
 * 通过正则提取指定选择器的规则体，断言关键主题变量与
 * View Transition 动画定义存在。
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/** 读取 style.css 源码 */
const styleSource = readFileSync(resolve(__dirname, './style.css'), 'utf8')

/**
 * 提取选择器对应的规则体（不含花括号）。
 * 对选择器中的正则特殊字符做转义，避免匹配失真。
 */
const getRuleBody = (selector: string) => {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = styleSource.match(new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`, 'm'))

  return match?.[1] ?? ''
}

describe('style theme tokens', () => {
  it('uses theme variables for the main shell and readable text blocks', () => {
    // 页面外壳使用主题背景变量；正文与标签使用主题文字变量
    expect(getRuleBody('.page-shell')).toContain('background: var(--bg);')
    expect(getRuleBody('.lead')).toContain('color: var(--muted);')
    expect(getRuleBody('.inline-tag')).toContain('color: var(--text);')
    expect(getRuleBody('.social-links')).toContain('color: var(--text);')
  })

  it('keeps page content above the theme transition overlay', () => {
    // 内容层位于背景之上；且不应存在旧的 .theme-transition 遮罩样式
    expect(getRuleBody('.page-content')).toContain('z-index: 1;')
    expect(styleSource).not.toContain('.theme-transition')
  })

  it('defines css-driven view transition reveal layers', () => {
    // 定义了 View Transition 新旧快照的层级与扩散/收缩关键帧
    expect(styleSource).toContain('::view-transition-old(root)')
    expect(styleSource).toContain('::view-transition-new(root)')
    expect(styleSource).toContain('z-index: -1;')
    expect(styleSource).toContain('@keyframes theme-reveal-expand')
    expect(styleSource).toContain('@keyframes theme-reveal-contract')
  })
})
