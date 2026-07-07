<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import PlumGrowthBackground from './generative/plum-growth/PlumGrowthBackground.vue'

type ThemeMode = 'dark' | 'light'

interface ThemeTransitionState {
  x: number
  y: number
  size: number
  target: ThemeMode
}

const links = ['Home', 'Notes', 'Archive', 'About']
const creatorTags = ['Canvas', 'Generative Art', 'Recursive Motion', 'Visual Notes']
const linksOut = ['GitHub', 'Experiments', 'Sketchbook', 'RSS']
const TRANSITION_THEME_DELAY = 220
const TRANSITION_TOTAL_DURATION = 620
const theme = ref<ThemeMode>('dark')
const themeTransition = ref<ThemeTransitionState | null>(null)

let transitionThemeTimer = 0
let transitionCleanupTimer = 0

const transitionPalette: Record<
  ThemeMode,
  { fill: string, ring: string, glow: string }
> = {
  dark: {
    fill: '#050505',
    ring: 'rgba(207, 214, 228, 0.46)',
    glow: 'rgba(23, 27, 36, 0.4)',
  },
  light: {
    fill: '#f5f1ea',
    ring: 'rgba(255, 255, 255, 0.84)',
    glow: 'rgba(239, 231, 221, 0.4)',
  },
}

const applyTheme = (value: ThemeMode) => {
  document.documentElement.dataset.theme = value
  localStorage.setItem('plum-theme', value)
}

const clearTransitionTimers = () => {
  window.clearTimeout(transitionThemeTimer)
  window.clearTimeout(transitionCleanupTimer)
}

const getTransitionSource = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    }
  }

  const rect = target.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2

  return {
    x: Number.isFinite(x) ? x : window.innerWidth / 2,
    y: Number.isFinite(y) ? y : window.innerHeight / 2,
  }
}

const getTransitionSize = (x: number, y: number) => {
  const radius = Math.max(
    Math.hypot(x, y),
    Math.hypot(window.innerWidth - x, y),
    Math.hypot(x, window.innerHeight - y),
    Math.hypot(window.innerWidth - x, window.innerHeight - y),
  )

  return radius * 2
}

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const startThemeTransition = (nextTheme: ThemeMode, target: EventTarget | null) => {
  if (prefersReducedMotion()) {
    theme.value = nextTheme
    themeTransition.value = null
    return
  }

  const origin = getTransitionSource(target)

  clearTransitionTimers()
  themeTransition.value = {
    x: origin.x,
    y: origin.y,
    size: getTransitionSize(origin.x, origin.y),
    target: nextTheme,
  }

  transitionThemeTimer = window.setTimeout(() => {
    theme.value = nextTheme
  }, TRANSITION_THEME_DELAY)

  transitionCleanupTimer = window.setTimeout(() => {
    themeTransition.value = null
  }, TRANSITION_TOTAL_DURATION)
}

const toggleTheme = (event: MouseEvent) => {
  if (themeTransition.value) {
    return
  }

  const nextTheme = theme.value === 'dark' ? 'light' : 'dark'
  startThemeTransition(nextTheme, event.currentTarget)
}

const themeToggleLabel = computed(() =>
  theme.value === 'dark' ? '切换到亮色模式' : '切换到深色模式')

const themeTransitionStyle = computed(() => {
  if (!themeTransition.value) {
    return {}
  }

  const palette = transitionPalette[themeTransition.value.target]

  return {
    '--theme-transition-x': `${themeTransition.value.x}px`,
    '--theme-transition-y': `${themeTransition.value.y}px`,
    '--theme-transition-size': `${themeTransition.value.size}px`,
    '--theme-transition-fill': palette.fill,
    '--theme-transition-ring': palette.ring,
    '--theme-transition-glow': palette.glow,
  }
})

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

onBeforeUnmount(() => {
  clearTransitionTimers()
})
</script>

<template>
  <div class="page-shell">
    <PlumGrowthBackground />
    <div v-if="themeTransition" class="theme-transition" aria-hidden="true">
      <div class="theme-transition__wave" :style="themeTransitionStyle"></div>
    </div>

    <main class="page-content">
      <header class="site-header">
        <a class="brand" href="/" aria-label="Plum Growth Journal">pg</a>
        <nav class="site-nav" aria-label="Primary">
          <a v-for="link in links" :key="link" href="/">{{ link }}</a>
          <button
            class="theme-toggle"
            type="button"
            :aria-label="themeToggleLabel"
            @click="toggleTheme"
          >
            <svg
              v-if="theme === 'light'"
              class="theme-toggle__icon theme-toggle__icon--sun"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4"></circle>
              <path d="M12 2.75v2.1"></path>
              <path d="M12 19.15v2.1"></path>
              <path d="m4.92 4.92 1.48 1.48"></path>
              <path d="m17.6 17.6 1.48 1.48"></path>
              <path d="M2.75 12h2.1"></path>
              <path d="M19.15 12h2.1"></path>
              <path d="m4.92 19.08 1.48-1.48"></path>
              <path d="m17.6 6.4 1.48-1.48"></path>
            </svg>
            <svg
              v-else
              class="theme-toggle__icon theme-toggle__icon--moon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                d="M20.2 14.55a8.35 8.35 0 1 1-10.75-10.8 7.2 7.2 0 1 0 10.75 10.8Z"
              ></path>
            </svg>
            <span class="sr-only">{{ themeToggleLabel }}</span>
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
