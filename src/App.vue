<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

import PlumGrowthBackground from './generative/plum-growth/PlumGrowthBackground.vue'

type ThemeMode = 'dark' | 'light'

interface ThemeViewTransition {
  ready: Promise<void>
  finished: Promise<void>
}

const links = ['Home', 'Notes', 'Archive', 'About']
const creatorTags = ['Canvas', 'Generative Art', 'Recursive Motion', 'Visual Notes']
const linksOut = ['GitHub', 'Experiments', 'Sketchbook', 'RSS']
const theme = ref<ThemeMode>('dark')

const applyTheme = (value: ThemeMode) => {
  document.documentElement.dataset.theme = value
  localStorage.setItem('plum-theme', value)
}

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const getTransitionOrigin = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    }
  }

  const rect = target.getBoundingClientRect()

  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  }
}

const getTransitionRadius = (x: number, y: number) => Math.max(
  Math.hypot(x, y),
  Math.hypot(window.innerWidth - x, y),
  Math.hypot(x, window.innerHeight - y),
  Math.hypot(window.innerWidth - x, window.innerHeight - y),
)

const toggleTheme = async (event: MouseEvent) => {
  const nextTheme = theme.value === 'dark' ? 'light' : 'dark'
  const root = document.documentElement
  const startViewTransition = (document as Document & {
    startViewTransition?: (callback: () => Promise<void>) => ThemeViewTransition
  }).startViewTransition

  if (!startViewTransition || prefersReducedMotion()) {
    theme.value = nextTheme
    return
  }

  const { x, y } = getTransitionOrigin(event.currentTarget)
  const radius = getTransitionRadius(x, y)

  root.style.setProperty('--theme-transition-x', `${x}px`)
  root.style.setProperty('--theme-transition-y', `${y}px`)
  root.style.setProperty('--theme-transition-radius', `${radius}px`)

  const transition = startViewTransition(async () => {
    theme.value = nextTheme
    applyTheme(nextTheme)
    await nextTick()
  })

  transition.ready.then(() => {
    root.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${radius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 520,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        pseudoElement: '::view-transition-new(root)',
      } as KeyframeAnimationOptions & { pseudoElement: string },
    )
  })

  transition.finished.finally(() => {
    root.style.removeProperty('--theme-transition-x')
    root.style.removeProperty('--theme-transition-y')
    root.style.removeProperty('--theme-transition-radius')
  })
}

const themeToggleLabel = computed(() =>
  theme.value === 'dark' ? '切换到亮色模式' : '切换到深色模式')

onMounted(() => {
  const bootTheme = document.documentElement.dataset.theme

  if (bootTheme === 'light' || bootTheme === 'dark')
    theme.value = bootTheme

  applyTheme(theme.value)
})

watch(theme, (value) => {
  applyTheme(value)
})
</script>

<template>
  <div class="page-shell">
    <PlumGrowthBackground />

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
