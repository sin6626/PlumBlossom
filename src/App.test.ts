/**
 * App 根组件测试。
 * 覆盖：首页骨架渲染、主题切换（直接切换 / 原生 View Transition 分支）、
 * 以及切换主题时梅花背景不被重挂载。
 */
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from './App.vue'

describe('App', () => {
  // 每个用例前清空 localStorage 与 data-theme，避免相互影响
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  // 每个用例后恢复真实计时器并移除注入的 startViewTransition
  afterEach(() => {
    vi.useRealTimers()
    delete (document as Document & { startViewTransition?: unknown }).startViewTransition
  })

  it('renders a dark single-column intro layout without note cards', () => {
    const wrapper = mount(App)

    expect(wrapper.text()).toContain('Plum Growth Journal')
    expect(wrapper.text()).toContain('A quiet homepage for observing recursive growth')
    expect(wrapper.text()).toContain('Find me on')
    // 当前骨架版不渲染任何笔记卡片
    expect(wrapper.findAll('.note-card')).toHaveLength(0)
  })

  it('shows icon toggle and switches theme immediately without fullscreen overlay', async () => {
    const wrapper = mount(App)

    // 默认深色主题 + 月亮图标 + 对应无障碍标签
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(wrapper.get('.theme-toggle').attributes('aria-label')).toContain('切换到亮色')
    expect(wrapper.find('.theme-toggle__icon--moon').exists()).toBe(true)
    expect(wrapper.find('.theme-toggle__icon--sun').exists()).toBe(false)

    // 点击切换：立即变为浅色，且不产生旧的 .theme-transition 遮罩
    await wrapper.get('.theme-toggle').trigger('click')

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(wrapper.get('.theme-toggle').attributes('aria-label')).toContain('切换到深色')
    expect(wrapper.find('.theme-toggle__icon--sun').exists()).toBe(true)
    expect(wrapper.find('.theme-transition').exists()).toBe(false)
  })

  it('uses native view transition when available', async () => {
    let transitionThis: unknown
    // 注入一个模拟的 startViewTransition：立即执行回调并返回已完成的 Promise
    const startViewTransition = vi.fn(function (
      this: Document,
      callback: () => Promise<void>,
    ) {
      transitionThis = this
      void callback()
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
      }
    })

    ;(document as Document & { startViewTransition?: typeof startViewTransition }).startViewTransition = startViewTransition

    const wrapper = mount(App)

    await wrapper.get('.theme-toggle').trigger('click')
    await Promise.resolve()
    await Promise.resolve()

    // 确认调用的是原生 API，this 指向 document，主题已切换，
    // 且过渡动画类在过渡结束后被清理
    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(transitionThis).toBe(document)
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.classList.contains('theme-reveal-expand')).toBe(false)
  })

  it('expands from dark to light and contracts from light to dark', async () => {
    // 可控的 finished Promise，用于手动决定过渡何时结束
    let finishTransition = () => {}
    const startViewTransition = vi.fn((callback: () => Promise<void>) => {
      void callback()

      return {
        ready: Promise.resolve(),
        finished: new Promise<void>((resolve) => {
          finishTransition = resolve
        }),
      }
    })

    ;(document as Document & { startViewTransition?: typeof startViewTransition }).startViewTransition = startViewTransition
    const wrapper = mount(App)

    // 深→浅：使用扩散类 theme-reveal-expand
    await wrapper.get('.theme-toggle').trigger('click')
    expect(document.documentElement.classList.contains('theme-reveal-expand')).toBe(true)
    // 结束第一个过渡后再切一次
    finishTransition()
    await Promise.resolve()

    // 浅→深：使用收缩类 theme-reveal-contract
    await wrapper.get('.theme-toggle').trigger('click')
    expect(document.documentElement.classList.contains('theme-reveal-contract')).toBe(true)
  })

  it('does not remount the plum background when toggling theme', async () => {
    const wrapper = mount(App)
    // 记录切换前的背景容器与 canvas 元素引用
    const background = wrapper.get('.plum-background').element
    const canvas = wrapper.get('.plum-background__canvas').element

    await wrapper.get('.theme-toggle').trigger('click')

    // 主题已切换，但背景 DOM 元素保持同一引用（未被重挂载）
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(wrapper.get('.plum-background').element).toBe(background)
    expect(wrapper.get('.plum-background__canvas').element).toBe(canvas)
  })
})
