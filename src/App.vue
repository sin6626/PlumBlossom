<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

import PlumGrowthBackground from './generative/plum-growth/PlumGrowthBackground.vue'

const links = ['Home', 'Notes', 'Archive', 'About']
const creatorTags = ['Canvas', 'Generative Art', 'Recursive Motion', 'Visual Notes']
const linksOut = ['GitHub', 'Experiments', 'Sketchbook', 'RSS']
const theme = ref<'dark' | 'light'>('dark')

const applyTheme = (value: 'dark' | 'light') => {
  document.documentElement.dataset.theme = value
  localStorage.setItem('plum-theme', value)
}

const toggleTheme = () => {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}

onMounted(() => {
  const savedTheme = localStorage.getItem('plum-theme')
  if (savedTheme === 'light' || savedTheme === 'dark') {
    theme.value = savedTheme
  }
  else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    theme.value = 'light'
  }
  applyTheme(theme.value)
})

watch(theme, (value) => {
  applyTheme(value)
})
</script>

<template>
  <div class="page-shell">
    <PlumGrowthBackground :key="theme" />

    <main class="page-content">
      <header class="site-header">
        <a class="brand" href="/" aria-label="Plum Growth Journal">pg</a>
        <nav class="site-nav" aria-label="Primary">
          <a v-for="link in links" :key="link" href="/">{{ link }}</a>
          <button class="theme-toggle" type="button" @click="toggleTheme">
            {{ theme === 'dark' ? 'Light' : 'Dark' }}
          </button>
        </nav>
      </header>

      <section class="intro-shell" aria-label="Intro">
        <h1>Plum Growth Journal</h1>
        <p class="lead">
          A quiet homepage for observing recursive growth in a reading-first
          layout.
        </p>

        <p>
          This version is intentionally restrained. The goal is to judge how a
          branching generative background feels when the foreground is reduced
          to a simple homepage skeleton instead of layered cards and panels.
        </p>

        <p class="tag-line">
          Working with
          <span
            v-for="tag in creatorTags"
            :key="tag"
            class="inline-tag"
          >
            {{ tag }}
          </span>
        </p>

        <p>
          Three growth clusters sit behind the content and keep seeding new
          roots over time. The foreground stays narrow and open so the motion
          remains visible instead of being trapped inside modules.
        </p>

        <p>
          The page is not meant to be complete content. It is a visual harness
          for comparing background density, text contrast, and the balance
          between atmosphere and readability.
        </p>

        <div class="content-divider"></div>

        <section class="footer-links" aria-label="Social links">
          <h2>Find me on</h2>
          <div class="social-links">
            <a v-for="item in linksOut" :key="item" href="/">{{ item }}</a>
          </div>
        </section>
      </section>
    </main>
  </div>
</template>
