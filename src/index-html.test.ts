/**
 * index.html 首屏主题启动脚本测试。
 * 直接读取源码字符串，断言启动脚本的关键逻辑存在，
 * 避免将来重构时丢掉"应用挂载前先设置 data-theme"的行为。
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/** 读取 index.html 源码（编译前） */
const htmlSource = readFileSync(resolve(__dirname, '../index.html'), 'utf8')

describe('index html theme bootstrap', () => {
  it('sets the initial data-theme before the app mounts', () => {
    // 启动脚本应读取 localStorage、系统浅色偏好，并设置 data-theme
    expect(htmlSource).toContain("localStorage.getItem('plum-theme')")
    expect(htmlSource).toContain("window.matchMedia('(prefers-color-scheme: light)')")
    expect(htmlSource).toContain("document.documentElement.dataset.theme = 'light'")
    expect(htmlSource).toContain("document.documentElement.dataset.theme = 'dark'")
  })
})
