<script setup lang="ts">
/**
 * 博客首页外壳组件。
 *
 * 布局：接近 antfu.me 的深色单列首页骨架。
 * - 背景：全屏梅花生长 canvas（PlumGrowthBackground，三个生长源随机出根）；
 * - 前景：中性占位内容（导航、标题、介绍、外部链接），保证可读性；
 * - 主题切换：使用原生 View Transition API 做圆形扩散/收缩动画。
 */
import { computed, onMounted, ref, watch } from 'vue'

import PlumGrowthBackground from './generative/plum-growth/PlumGrowthBackground.vue'

/** 主题模式：深色 / 浅色 */
type ThemeMode = 'dark' | 'light'

/** 原生 View Transition API 返回对象的类型形状 */
interface ThemeViewTransition {
  ready: Promise<void>
  finished: Promise<void>
}

/** 主导航链接（中性占位，不绑定真实作者身份） */
const links = ['Home', 'Notes', 'Archive', 'About']
/** 技能 / 创作方向标签 */
const creatorTags = ['Canvas', 'Generative Art', 'Recursive Motion', 'Visual Notes']
/** 外部社交链接（占位） */
const linksOut = ['GitHub', 'Experiments', 'Sketchbook', 'RSS']
/** 当前主题（默认深色） */
const theme = ref<ThemeMode>('dark')

/**
 * 应用主题：写 html 根节点的 data-theme 属性，并持久化到 localStorage，
 * 供 index.html 首屏启动脚本读取，避免刷新时闪白/闪黑。
 */
const applyTheme = (value: ThemeMode) => {
  document.documentElement.dataset.theme = value
  localStorage.setItem('plum-theme', value)
}

/** 用户是否偏好减少动画（用于降级跳过 View Transition） */
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * 计算主题切换动画的扩散原点：
 * 优先取点击按钮中心，非元素事件时回退到屏幕中心。
 */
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

/** 计算从扩散原点到屏幕四个角的距离最大值，作为圆形扩散的最终半径 */
const getTransitionRadius = (x: number, y: number) => Math.max(
  Math.hypot(x, y),
  Math.hypot(window.innerWidth - x, y),
  Math.hypot(x, window.innerHeight - y),
  Math.hypot(window.innerWidth - x, window.innerHeight - y),
)

/**
 * 切换主题：
 * - 若浏览器不支持原生 View Transition 或用户偏好减少动画，则直接切换；
 * - 否则在根节点上设置扩散圆形参数与动画类，调用 startViewTransition
 *   在过渡期间完成主题切换，动画结束后清理临时 CSS 变量与类名。
 */
const toggleTheme = async (event: MouseEvent) => {
  const nextTheme = theme.value === 'dark' ? 'light' : 'dark'
  const root = document.documentElement
  // 判断浏览器是否提供原生 startViewTransition
  const canStartViewTransition = Boolean((document as Document & {
    startViewTransition?: (callback: () => Promise<void>) => ThemeViewTransition
  }).startViewTransition)

  // 不支持或需减少动画：直接切换主题，不做圆形过渡
  if (!canStartViewTransition || prefersReducedMotion()) {
    theme.value = nextTheme
    return
  }

  const { x, y } = getTransitionOrigin(event.currentTarget)
  const radius = getTransitionRadius(x, y)

  // 把扩散圆心与半径写入 CSS 变量，供 style.css 中 clip-path 使用
  root.style.setProperty('--theme-transition-x', `${x}px`)
  root.style.setProperty('--theme-transition-y', `${y}px`)
  root.style.setProperty('--theme-transition-radius', `${radius}px`)
  // 深→浅用扩散动画，浅→深用收缩动画
  const transitionClass = nextTheme === 'light'
    ? 'theme-reveal-expand'
    : 'theme-reveal-contract'
  root.classList.add(transitionClass)

  const transition = (document as Document & {
    startViewTransition: (callback: () => Promise<void>) => ThemeViewTransition
  }).startViewTransition(async () => {
    theme.value = nextTheme
    applyTheme(nextTheme)
  })

  // 过渡结束后移除临时类名与 CSS 变量，避免污染后续状态
  transition.finished.finally(() => {
    root.classList.remove(transitionClass)
    root.style.removeProperty('--theme-transition-x')
    root.style.removeProperty('--theme-transition-y')
    root.style.removeProperty('--theme-transition-radius')
  })
}

/** 主题切换按钮的无障碍标签文案 */
const themeToggleLabel = computed(() =>
  theme.value === 'dark' ? '切换到亮色模式' : '切换到深色模式')

// 挂载时读取首屏启动脚本预设的主题，保持一致性
onMounted(() => {
  const bootTheme = document.documentElement.dataset.theme

  if (bootTheme === 'light' || bootTheme === 'dark')
    theme.value = bootTheme

  applyTheme(theme.value)
})

// 主题变化时同步应用到页面（非 View Transition 分支也走这里）
watch(theme, (value) => {
  applyTheme(value)
})
</script>

<template>
  <div class="page-shell">
    <PlumGrowthBackground />

    <main class="page-content">
      <!-- 顶部导航：品牌 + 主导航 + 主题切换按钮 -->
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
            <!-- 浅色主题时显示太阳图标 -->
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
            <!-- 深色主题时显示月亮图标 -->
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

      <!-- 首页占位内容：保持轻盈、留白，重点观察背景动画的观感 -->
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

        <!-- 底部社交链接（占位） -->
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
