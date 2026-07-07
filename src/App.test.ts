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
  })

  it('renders a dark single-column intro layout without note cards', () => {
    const wrapper = mount(App)

    expect(wrapper.text()).toContain('Plum Growth Journal')
    expect(wrapper.text()).toContain('A quiet homepage for observing recursive growth')
    expect(wrapper.text()).toContain('Find me on')
    expect(wrapper.findAll('.note-card')).toHaveLength(0)
  })

  it('shows icon toggle and switches theme through the ripple transition', async () => {
    vi.useFakeTimers()
    const wrapper = mount(App)

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(wrapper.get('.theme-toggle').attributes('aria-label')).toContain('切换到亮色')
    expect(wrapper.find('.theme-toggle__icon--moon').exists()).toBe(true)
    expect(wrapper.find('.theme-toggle__icon--sun').exists()).toBe(false)

    await wrapper.get('.theme-toggle').trigger('click')

    expect(wrapper.find('.theme-transition').exists()).toBe(true)
    expect(document.documentElement.dataset.theme).toBe('dark')

    await vi.advanceTimersByTimeAsync(220)
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(wrapper.get('.theme-toggle').attributes('aria-label')).toContain('切换到深色')
    expect(wrapper.find('.theme-toggle__icon--sun').exists()).toBe(true)

    await vi.advanceTimersByTimeAsync(420)
    expect(wrapper.find('.theme-transition').exists()).toBe(false)
  })

  it('does not remount the plum background when toggling theme', async () => {
    vi.useFakeTimers()
    const wrapper = mount(App)
    const background = wrapper.get('.plum-background').element
    const canvas = wrapper.get('.plum-background__canvas').element

    await wrapper.get('.theme-toggle').trigger('click')
    await vi.advanceTimersByTimeAsync(640)

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(wrapper.get('.plum-background').element).toBe(background)
    expect(wrapper.get('.plum-background__canvas').element).toBe(canvas)
  })
})
