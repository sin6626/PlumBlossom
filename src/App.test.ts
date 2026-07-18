import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from './App.vue'

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  afterEach(() => {
    vi.useRealTimers()
    delete (document as Document & { startViewTransition?: unknown }).startViewTransition
  })

  it('renders a dark single-column intro layout without note cards', () => {
    const wrapper = mount(App)

    expect(wrapper.text()).toContain('Plum Growth Journal')
    expect(wrapper.text()).toContain('A quiet homepage for observing recursive growth')
    expect(wrapper.text()).toContain('Find me on')
    expect(wrapper.findAll('.note-card')).toHaveLength(0)
  })

  it('shows icon toggle and switches theme immediately without fullscreen overlay', async () => {
    const wrapper = mount(App)

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(wrapper.get('.theme-toggle').attributes('aria-label')).toContain('切换到亮色')
    expect(wrapper.find('.theme-toggle__icon--moon').exists()).toBe(true)
    expect(wrapper.find('.theme-toggle__icon--sun').exists()).toBe(false)

    await wrapper.get('.theme-toggle').trigger('click')

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(wrapper.get('.theme-toggle').attributes('aria-label')).toContain('切换到深色')
    expect(wrapper.find('.theme-toggle__icon--sun').exists()).toBe(true)
    expect(wrapper.find('.theme-transition').exists()).toBe(false)
  })

  it('uses native view transition when available', async () => {
    let transitionThis: unknown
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

    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(transitionThis).toBe(document)
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.classList.contains('theme-reveal-expand')).toBe(false)
  })

  it('expands from dark to light and contracts from light to dark', async () => {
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

    await wrapper.get('.theme-toggle').trigger('click')
    expect(document.documentElement.classList.contains('theme-reveal-expand')).toBe(true)
    finishTransition()
    await Promise.resolve()

    await wrapper.get('.theme-toggle').trigger('click')
    expect(document.documentElement.classList.contains('theme-reveal-contract')).toBe(true)
  })

  it('does not remount the plum background when toggling theme', async () => {
    const wrapper = mount(App)
    const background = wrapper.get('.plum-background').element
    const canvas = wrapper.get('.plum-background__canvas').element

    await wrapper.get('.theme-toggle').trigger('click')

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(wrapper.get('.plum-background').element).toBe(background)
    expect(wrapper.get('.plum-background__canvas').element).toBe(canvas)
  })
})
