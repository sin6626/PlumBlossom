import type { Branch, Point } from './types'

export interface PlumGrowthController {
  resize: () => void
  dispose: () => void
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
  let anchors = getSeedAnchors(window.innerWidth, window.innerHeight)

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

  const randomBetween = (min: number, max: number) =>
    min + Math.random() * (max - min)

  const step = (branch: Branch, depth = 0) => {
    const end = getEndPoint(branch)
    drawBranch(branch)

    if (depth < 3 || Math.random() < 0.4) {
      pendingTasks.push(() => {
        step(
          {
            start: end,
            length: Math.max(2.5, branch.length + randomBetween(-3.2, 4.2)),
            theta: branch.theta - 0.28 * Math.random(),
          },
          depth + 1,
        )
      })
    }

    if (depth < 3 || Math.random() < 0.4) {
      pendingTasks.push(() => {
        step(
          {
            start: end,
            length: Math.max(2.5, branch.length + randomBetween(-3.2, 4.2)),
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
      length: randomBetween(8, 12),
      theta: getInitialTheta(index),
    })
  }

  const seedInitialRoots = () => {
    pendingTasks.length = 0
    anchors.forEach((anchor, index) => {
      for (let root = 0; root < 4; root += 1) {
        spawnRoot(anchor, index)
      }
    })

    for (let generation = 0; generation < 7; generation += 1) {
      const tasks = [...pendingTasks]
      pendingTasks.length = 0
      tasks.forEach((task) => task())
    }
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
      if (frameCount % 10 === 0) {
        flushFrame()
      }
      if (frameCount % 36 === 0) {
        const index = Math.floor(Math.random() * anchors.length)
        spawnRoot(anchors[index], index)
      }
      loop()
    })
  }

  const paint = (width: number, height: number, scale: number) => {
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.strokeStyle = 'rgba(212, 214, 220, 0.108)'
    context.lineWidth = 0.62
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
  resize()
  loop()

  return {
    resize,
    dispose: () => {
      disposed = true
      window.cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
    },
  }
}
