# Plum Blog 首页实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个用于观察 generative art 背景效果的单页博客首页，并把现有生长动画从 `App.vue` 独立归档到专用目录中。

**Architecture:** 页面保持单页结构，`App.vue` 只负责前景内容编排；背景动画迁移到 `src/generative/plum-growth/` 目录下的专用组件中，由组件自行完成 canvas 初始化、动画启动、尺寸同步与清理。全局样式负责建立参考 `antfu.me` 的轻盈排版、半透明卡片和背景层级。

**Tech Stack:** `Vue 3`, `Vite`, `Tailwind CSS v4`, `HTML Canvas`, `TypeScript in Vue SFC`

---

## 文件结构

- Create: `H:\Project\PlumBlossom\src\generative\plum-growth\types.ts`
- Create: `H:\Project\PlumBlossom\src\generative\plum-growth\plumGrowth.ts`
- Create: `H:\Project\PlumBlossom\src\generative\plum-growth\PlumGrowthBackground.vue`
- Modify: `H:\Project\PlumBlossom\src\App.vue`
- Modify: `H:\Project\PlumBlossom\src\style.css`
- Test/Verify: `npm run build`

### Task 1: 归档并包装现有生长算法

**Files:**
- Create: `H:\Project\PlumBlossom\src\generative\plum-growth\types.ts`
- Create: `H:\Project\PlumBlossom\src\generative\plum-growth\plumGrowth.ts`
- Create: `H:\Project\PlumBlossom\src\generative\plum-growth\PlumGrowthBackground.vue`
- Modify: `H:\Project\PlumBlossom\src\App.vue`

- [ ] **Step 1: 写一个失败前的目录与接口草案**

```ts
// src/generative/plum-growth/types.ts
export interface Point {
  x: number
  y: number
}

export interface Branch {
  start: Point
  length: number
  theta: number
}
```

```ts
// src/generative/plum-growth/plumGrowth.ts
import type { Branch, Point } from './types'

export interface PlumGrowthController {
  resize: () => void
  dispose: () => void
}

export function createPlumGrowth(
  canvas: HTMLCanvasElement,
): PlumGrowthController {
  throw new Error('not implemented')
}
```

```vue
<!-- src/generative/plum-growth/PlumGrowthBackground.vue -->
<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { createPlumGrowth } from './plumGrowth'

const canvasRef = ref<HTMLCanvasElement | null>(null)
let controller: ReturnType<typeof createPlumGrowth> | null = null

onMounted(() => {
  if (!canvasRef.value) return
  controller = createPlumGrowth(canvasRef.value)
})

onBeforeUnmount(() => {
  controller?.dispose()
})
</script>

<template>
  <canvas ref="canvasRef" class="plum-background__canvas"></canvas>
</template>
```

- [ ] **Step 2: 直接实现最小可用的算法归档**

```ts
// src/generative/plum-growth/plumGrowth.ts
import type { Branch, Point } from './types'

export interface PlumGrowthController {
  resize: () => void
  dispose: () => void
}

const BASE_WIDTH = 600
const BASE_HEIGHT = 600

export function createPlumGrowth(
  canvas: HTMLCanvasElement,
): PlumGrowthController {
  const context = canvas.getContext('2d')
  if (!context) {
    return {
      resize: () => {},
      dispose: () => {},
    }
  }

  const pendingTasks: Array<() => void> = []
  let animationFrameId = 0
  let frameCount = 0
  let disposed = false

  const getScale = () => window.devicePixelRatio || 1

  const lineTo = (p1: Point, p2: Point) => {
    context.beginPath()
    context.moveTo(p1.x, p1.y)
    context.lineTo(p2.x, p2.y)
    context.stroke()
  }

  const getEndPoint = (branch: Branch): Point => ({
    x: branch.start.x + branch.length * Math.cos(branch.theta),
    y: branch.start.y + branch.length * Math.sin(branch.theta),
  })

  const drawBranch = (branch: Branch) => {
    lineTo(branch.start, getEndPoint(branch))
  }

  const step = (branch: Branch, depth = 0) => {
    const end = getEndPoint(branch)
    drawBranch(branch)

    if (depth < 5 || Math.random() < 0.5) {
      pendingTasks.push(() => {
        step(
          {
            start: end,
            length: branch.length + (Math.random() * 10 - 5),
            theta: branch.theta - 0.4 * Math.random(),
          },
          depth + 1,
        )
      })
    }

    if (depth < 5 || Math.random() < 0.5) {
      pendingTasks.push(() => {
        step(
          {
            start: end,
            length: branch.length + (Math.random() * 10 - 5),
            theta: branch.theta + 0.4 * Math.random(),
          },
          depth + 1,
        )
      })
    }
  }

  const flushFrame = () => {
    const tasks = [...pendingTasks]
    pendingTasks.length = 0
    tasks.forEach((task) => task())
  }

  const renderLoop = () => {
    if (disposed) return
    animationFrameId = window.requestAnimationFrame(() => {
      frameCount += 1
      if (frameCount % 10 === 0) {
        flushFrame()
      }
      renderLoop()
    })
  }

  const paintBackground = () => {
    const { width, height } = canvas.getBoundingClientRect()
    context.save()
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.restore()
    context.strokeStyle = 'rgba(89, 74, 61, 0.28)'
    context.lineWidth = 1.1
    step({
      start: { x: width / 2, y: height },
      length: 5,
      theta: -Math.PI / 2,
    })
  }

  const resize = () => {
    const scale = getScale()
    const width = window.innerWidth
    const height = window.innerHeight
    canvas.width = Math.max(1, Math.floor(width * scale))
    canvas.height = Math.max(1, Math.floor(height * scale))
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    context.setTransform(scale, 0, 0, scale, 0, 0)
    paintBackground()
  }

  const handleResize = () => {
    resize()
  }

  window.addEventListener('resize', handleResize)
  resize()
  renderLoop()

  return {
    resize,
    dispose: () => {
      disposed = true
      window.cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
    },
  }
}
```

- [ ] **Step 3: 把组件挂进页面而不是继续把算法留在 `App.vue`**

```vue
<!-- src/App.vue -->
<script setup lang="ts">
import PlumGrowthBackground from './generative/plum-growth/PlumGrowthBackground.vue'
</script>

<template>
  <div class="page-shell">
    <PlumGrowthBackground />
    <main class="page-content">
      <p>content placeholder</p>
    </main>
  </div>
</template>
```

- [ ] **Step 4: 提交本任务**

```bash
git add src/App.vue src/generative/plum-growth
git commit -m "refactor: extract plum growth background"
```

### Task 2: 实现博客首页前景结构

**Files:**
- Modify: `H:\Project\PlumBlossom\src\App.vue`

- [ ] **Step 1: 先把页面文案和结构写完整**

```vue
<script setup lang="ts">
import PlumGrowthBackground from './generative/plum-growth/PlumGrowthBackground.vue'

const links = ['Home', 'Notes', 'Archive', 'About']

const notes = [
  {
    title: 'Watching Branches Accumulate',
    meta: 'Field Note 001',
    summary: 'A soft landing page used to inspect how recursive growth behaves beneath readable content.',
  },
  {
    title: 'Balancing Motion and Reading',
    meta: 'Field Note 002',
    summary: 'A background can stay alive without stealing the eye if hierarchy, fog, and spacing are doing their job.',
  },
  {
    title: 'Canvas as Atmosphere',
    meta: 'Field Note 003',
    summary: 'The page is intentionally sparse so the growth system can be judged in context instead of isolation.',
  },
  {
    title: 'Quiet Frames for Generative Work',
    meta: 'Field Note 004',
    summary: 'Thin borders, translucent cards, and restrained contrast keep the animation present but not noisy.',
  },
]
</script>

<template>
  <div class="page-shell">
    <PlumGrowthBackground />

    <div class="page-noise"></div>

    <main class="page-content">
      <header class="site-header panel">
        <a class="brand" href="/">Plum Growth Study</a>
        <nav class="site-nav" aria-label="Primary">
          <a v-for="link in links" :key="link" href="/">{{ link }}</a>
        </nav>
      </header>

      <section class="hero panel">
        <p class="eyebrow">Generative background preview</p>
        <h1>
          A lightweight blog shell for observing recursive growth in a real
          reading layout.
        </h1>
        <p class="hero-copy">
          This page is intentionally neutral. The point is to see whether the
          living background still feels calm when navigation, copy blocks, and
          note cards begin to stack above it.
        </p>
      </section>

      <section class="notes-section">
        <div class="section-heading">
          <p class="eyebrow">Reading surface</p>
          <h2>Sample notes placed over the animation</h2>
        </div>

        <div class="notes-grid">
          <article v-for="note in notes" :key="note.title" class="note-card panel">
            <p class="note-meta">{{ note.meta }}</p>
            <h3>{{ note.title }}</h3>
            <p>{{ note.summary }}</p>
          </article>
        </div>
      </section>
    </main>
  </div>
</template>
```

- [ ] **Step 2: 检查模板是否能独立理解**

Run: `npm run build`

Expected: `vite build` 成功，且没有模板变量未定义错误

- [ ] **Step 3: 提交本任务**

```bash
git add src/App.vue
git commit -m "feat: add plum blog landing layout"
```

### Task 3: 建立全局样式与背景层级

**Files:**
- Modify: `H:\Project\PlumBlossom\src\style.css`
- Modify: `H:\Project\PlumBlossom\src\generative\plum-growth\PlumGrowthBackground.vue`

- [ ] **Step 1: 写入页面基础变量和布局样式**

```css
@import 'tailwindcss';

:root {
  --bg: #f4efe7;
  --panel: rgba(255, 252, 247, 0.66);
  --panel-strong: rgba(255, 252, 247, 0.84);
  --line: rgba(94, 78, 61, 0.16);
  --text: #5b5147;
  --text-strong: #221d18;
  --muted: #8f8173;
  --shadow: 0 24px 80px rgba(79, 60, 43, 0.12);
  --serif: 'Iowan Old Style', 'Palatino Linotype', 'Noto Serif SC', serif;
  --sans: 'Avenir Next', 'Segoe UI', sans-serif;
  font: 17px/1.6 var(--sans);
  color: var(--text);
  background:
    radial-gradient(circle at top, rgba(255, 255, 255, 0.7), transparent 45%),
    linear-gradient(180deg, #f7f1ea 0%, #efe7dc 100%);
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  min-width: 320px;
}

body::selection {
  background: rgba(150, 115, 78, 0.18);
}

a {
  color: inherit;
  text-decoration: none;
}

#app {
  min-height: 100dvh;
}

.page-shell {
  position: relative;
  min-height: 100dvh;
  overflow: hidden;
}

.page-noise {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.06)),
    radial-gradient(rgba(89, 74, 61, 0.03) 1px, transparent 1px);
  background-size: auto, 20px 20px;
  opacity: 0.45;
}

.page-content {
  position: relative;
  z-index: 1;
  width: min(1120px, calc(100vw - 40px));
  margin: 0 auto;
  padding: 24px 0 72px;
}

.panel {
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  backdrop-filter: blur(18px);
}
```

- [ ] **Step 2: 写入首页组件样式和背景 canvas 样式**

```css
.site-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px 20px;
  border-radius: 999px;
  margin-bottom: 56px;
}

.brand {
  font-size: 0.9rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-strong);
}

.site-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  color: var(--muted);
}

.site-nav a:hover {
  color: var(--text-strong);
}

.hero {
  padding: 48px;
  border-radius: 32px;
}

.eyebrow {
  margin: 0 0 14px;
  font-size: 0.78rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted);
}

.hero h1,
.section-heading h2,
.note-card h3 {
  margin: 0;
  color: var(--text-strong);
  font-family: var(--serif);
  font-weight: 600;
  line-height: 1.1;
}

.hero h1 {
  max-width: 11ch;
  font-size: clamp(3rem, 8vw, 5.8rem);
}

.hero-copy {
  max-width: 620px;
  margin: 24px 0 0;
  font-size: 1.05rem;
}

.notes-section {
  margin-top: 72px;
}

.section-heading {
  margin-bottom: 24px;
}

.section-heading h2 {
  font-size: clamp(1.8rem, 4vw, 2.8rem);
}

.notes-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.note-card {
  padding: 24px;
  border-radius: 24px;
  background: var(--panel-strong);
}

.note-meta {
  margin: 0 0 10px;
  color: var(--muted);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 0.78rem;
}

.note-card p:last-child {
  margin-bottom: 0;
}

.plum-background {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.plum-background__canvas {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0.9;
}

@media (max-width: 900px) {
  .site-header {
    border-radius: 28px;
    padding: 18px;
  }

  .hero {
    padding: 32px 24px;
    border-radius: 28px;
  }

  .notes-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .page-content {
    width: min(100vw - 24px, 1120px);
    padding-top: 16px;
  }

  .site-header {
    align-items: flex-start;
    flex-direction: column;
    margin-bottom: 36px;
  }

  .hero h1 {
    max-width: none;
  }
}
```

```vue
<!-- src/generative/plum-growth/PlumGrowthBackground.vue -->
<template>
  <div class="plum-background" aria-hidden="true">
    <canvas ref="canvasRef" class="plum-background__canvas"></canvas>
  </div>
</template>
```

- [ ] **Step 3: 运行构建验证整体样式接入**

Run: `npm run build`

Expected: `dist` 成功产出，且没有 CSS 或 Vue 编译错误

- [ ] **Step 4: 提交本任务**

```bash
git add src/style.css src/generative/plum-growth/PlumGrowthBackground.vue
git commit -m "style: create airy blog presentation shell"
```

### Task 4: 最终验证与收尾

**Files:**
- Modify: `H:\Project\PlumBlossom\AGENTS.md`

- [ ] **Step 1: 更新项目记录**

```md
## 实施记录

- `2026-06-28`：确认先做博客首页壳子，再单独整理现有生成算法
- `2026-06-28`：完成算法独立归档与博客首页背景展示页
```

- [ ] **Step 2: 运行最终验证**

Run: `npm run build`

Expected: 构建通过，生成 `dist/` 静态资源

- [ ] **Step 3: 查看工作区状态**

Run: `git status --short`

Expected: 只剩本次实现相关改动，且没有误删文件

- [ ] **Step 4: 提交最终结果**

```bash
git add AGENTS.md src/App.vue src/style.css src/generative/plum-growth
git commit -m "feat: build plum growth blog preview"
```
