import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import App from './App.vue'

describe('App', () => {
  it('renders a dark single-column intro layout without note cards', () => {
    const wrapper = mount(App)

    expect(wrapper.text()).toContain('Plum Growth Journal')
    expect(wrapper.text()).toContain('A quiet homepage for observing recursive growth')
    expect(wrapper.text()).toContain('Find me on')
    expect(wrapper.findAll('.note-card')).toHaveLength(0)
  })

  it('toggles between dark and light themes', async () => {
    const wrapper = mount(App)

    expect(document.documentElement.dataset.theme).toBe('dark')

    await wrapper.get('.theme-toggle').trigger('click')
    expect(document.documentElement.dataset.theme).toBe('light')

    await wrapper.get('.theme-toggle').trigger('click')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('does not remount the plum background when toggling theme', async () => {
    const wrapper = mount(App)
    const background = wrapper.get('.plum-background').element
    const canvas = wrapper.get('.plum-background__canvas').element

    await wrapper.get('.theme-toggle').trigger('click')

    expect(wrapper.get('.plum-background').element).toBe(background)
    expect(wrapper.get('.plum-background__canvas').element).toBe(canvas)
  })
})
