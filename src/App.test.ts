import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import App from './App.vue'

describe('App', () => {
  it('renders the landing copy and sample note section', () => {
    const wrapper = mount(App)

    expect(wrapper.text()).toContain('Generative background preview')
    expect(wrapper.text()).toContain('Sample notes placed over the animation')
    expect(wrapper.text()).toContain('Plum Growth Study')
  })
})
