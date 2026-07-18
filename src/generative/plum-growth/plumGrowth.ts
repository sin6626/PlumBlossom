import type { Branch, Point } from './types'

export interface PlumGrowthController {
  resize: () => void
  dispose: () => void
}

interface ParticleMark {
  point: Point
  radius: number
  alpha: number
}

const INIT_ITERATIONS = 3
const MAX_BRANCH_LENGTH = 12
const MIN_BRANCH_LENGTH = 3
export const FRAME_FLUSH_INTERVAL = 14

export function getRenderStyle() {
  const isLight = document.documentElement.dataset.theme === 'light'

  return {
    strokeStyle: isLight
      ? 'rgba(88, 74, 60, 0.2)'
      : 'rgba(220, 223, 230, 0.2)',
    lineWidth: 0.82,
    shadowBlur: 10,
    shadowColor: isLight
      ? 'rgba(126, 105, 86, 0.14)'
      : 'rgba(204, 210, 223, 0.26)',
    lineCap: 'round' as const,
    lineJoin: 'round' as const,
  }
}

export function getParticleStyle() {
  const isLight = document.documentElement.dataset.theme === 'light'

  return {
    fillBase: isLight ? '114, 97, 81' : '220, 223, 230',
    alpha: isLight ? 0.18 : 0.24,
    shadowBlur: 12,
    shadowColor: isLight
      ? 'rgba(144, 122, 102, 0.12)'
      : 'rgba(214, 219, 230, 0.18)',
  }
}

export function getSeedAnchors(width: number, height: number): Point[] {
  const point = (x: number, y: number): Point => ({
    x: Math.round(x),
    y: Math.round(y),
  })

  return [
    point(0, height * 0.44),
    point(width, height * 0.16),
    point(width, height * 0.76),
  ]
}

export function shouldGrowBranch(depth: number, randomValue: number): boolean {
  return depth < INIT_ITERATIONS || randomValue < 0.5
}

export function getNextBranchLength(currentLength: number): number {
  return Math.max(
    MIN_BRANCH_LENGTH,
    Math.min(MAX_BRANCH_LENGTH, currentLength + (Math.random() * 4 - 2)),
  )
}

export function getInitialRootBranches(anchors: Point[]): Branch[] {
  return anchors.map((anchor) => ({
    start: anchor,
    length: MIN_BRANCH_LENGTH,
    theta: 0,
  }))
}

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
  const drawnBranches: Branch[] = []
  const drawnParticles: ParticleMark[] = []
  let animationFrameId = 0
  let frameCount = 0
  let disposed = false
  let currentScale = 1
  let anchors = getSeedAnchors(window.innerWidth, window.innerHeight)

  const applyRenderStyle = () => {
    const renderStyle = getRenderStyle()
    context.strokeStyle = renderStyle.strokeStyle
    context.lineWidth = renderStyle.lineWidth
    context.shadowBlur = renderStyle.shadowBlur
    context.shadowColor = renderStyle.shadowColor
    context.lineCap = renderStyle.lineCap
    context.lineJoin = renderStyle.lineJoin
  }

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

  const paintBranch = (branch: Branch) => {
    lineTo(branch.start, getEndPoint(branch))
  }

  const paintParticle = ({ point, radius, alpha }: ParticleMark) => {
    const particleStyle = getParticleStyle()

    context.save()
    context.beginPath()
    context.fillStyle = `rgba(${particleStyle.fillBase}, ${alpha})`
    context.shadowBlur = particleStyle.shadowBlur
    context.shadowColor = particleStyle.shadowColor
    context.arc(point.x, point.y, radius, 0, Math.PI * 2)
    context.fill()
    context.restore()
  }

  const drawBranch = (branch: Branch) => {
    drawnBranches.push(branch)
    paintBranch(branch)
  }

  const drawParticle = (particle: ParticleMark) => {
    drawnParticles.push(particle)
    paintParticle(particle)
  }

  const repaintDrawnScene = () => {
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.setTransform(currentScale, 0, 0, currentScale, 0, 0)
    applyRenderStyle()
    drawnBranches.forEach(paintBranch)
    drawnParticles.forEach(paintParticle)
  }

  const scatterParticles = (point: Point, branchLength: number) => {
    if (branchLength < 5 || Math.random() > 0.42) {
      return
    }

    const particleStyle = getParticleStyle()
    const count = branchLength > 8 ? 2 : 1

    for (let index = 0; index < count; index += 1) {
      const drift = Math.random() * 10 - 5
      drawParticle({
        point: {
          x: point.x + drift,
          y: point.y + (Math.random() * 10 - 5),
        },
        radius: 0.45 + Math.random() * 0.95,
        alpha: particleStyle.alpha * (0.7 + Math.random() * 0.8),
      })
    }
  }

  const randomBetween = (min: number, max: number) =>
    min + Math.random() * (max - min)

  const step = (branch: Branch, depth = 0) => {
    const end = getEndPoint(branch)
    drawBranch(branch)
    scatterParticles(end, branch.length)

    if (shouldGrowBranch(depth, Math.random())) {
      pendingTasks.push(() => {
        step(
          {
            start: end,
            length: getNextBranchLength(branch.length),
            theta: branch.theta - 0.28 * Math.random(),
          },
          depth + 1,
        )
      })
    }

    if (shouldGrowBranch(depth, Math.random())) {
      pendingTasks.push(() => {
        step(
          {
            start: end,
            length: getNextBranchLength(branch.length),
            theta: branch.theta + 0.28 * Math.random(),
          },
          depth + 1,
        )
      })
    }
  }

  const getInitialTheta = (index: number) => {
    if (index === 0) {
      return randomBetween(-0.85, 0.85)
    }

    if (index === 1) {
      return randomBetween(1.95, 3.15)
    }

    return randomBetween(2.95, 4.25)
  }

  const spawnRoot = (anchor: Point, index: number) => {
    const jitter = Math.min(window.innerWidth, window.innerHeight) * 0.03

    const start =
      index === 0
        ? {
            x: anchor.x,
            y: anchor.y + randomBetween(-jitter, jitter),
          }
        : {
            x: anchor.x,
            y: anchor.y + randomBetween(-jitter, jitter),
          }

    step({
      start,
      length: randomBetween(MIN_BRANCH_LENGTH, MAX_BRANCH_LENGTH),
      theta: getInitialTheta(index),
    })
  }

  const seedInitialRoots = () => {
    pendingTasks.length = 0
    getInitialRootBranches(anchors).forEach((branch, index) => {
      pendingTasks.push(() => {
        spawnRoot(branch.start, index)
      })
    })
  }

  const flushFrame = () => {
    const tasks = [...pendingTasks]
    pendingTasks.length = 0
    tasks.forEach((task) => task())
  }

  const loop = () => {
    if (disposed) {
      return
    }

    animationFrameId = window.requestAnimationFrame(() => {
      frameCount += 1

      if (pendingTasks.length === 0) {
        animationFrameId = 0
        return
      }

      if (frameCount % FRAME_FLUSH_INTERVAL === 0) {
        flushFrame()
      }
      loop()
    })
  }

  const paint = (width: number, height: number, scale: number) => {
    currentScale = scale
    drawnBranches.length = 0
    drawnParticles.length = 0
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    applyRenderStyle()
    anchors = getSeedAnchors(width, height)
    seedInitialRoots()
  }

  const resize = () => {
    const width = window.innerWidth
    const height = window.innerHeight
    const scale = window.devicePixelRatio || 1

    canvas.width = Math.max(1, Math.floor(width * scale))
    canvas.height = Math.max(1, Math.floor(height * scale))
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`

    paint(width, height, scale)
  }

  const handleResize = () => {
    resize()
  }

  window.addEventListener('resize', handleResize)
  const themeObserver = new MutationObserver(repaintDrawnScene)
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })
  resize()
  loop()

  return {
    resize,
    dispose: () => {
      disposed = true
      window.cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
      themeObserver.disconnect()
    },
  }
}
