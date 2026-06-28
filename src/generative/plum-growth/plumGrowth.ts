import type { Branch, Point } from './types'

export interface PlumGrowthController {
  resize: () => void
  dispose: () => void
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

  const seed = (width: number, height: number) => {
    pendingTasks.length = 0
    step({
      start: { x: width / 2, y: height },
      length: 5,
      theta: -Math.PI / 2,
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
      if (frameCount % 10 === 0) {
        flushFrame()
      }
      loop()
    })
  }

  const paint = (width: number, height: number, scale: number) => {
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.strokeStyle = 'rgba(96, 78, 58, 0.24)'
    context.lineWidth = 1
    seed(width, height)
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
