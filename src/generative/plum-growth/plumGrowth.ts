/**
 * 梅花生长背景 —— 核心算法模块。
 *
 * 设计思路：
 * - 使用"递归分形 + 任务队列"模拟梅花枝条的逐帧生长动画。
 * - 每根枝条（Branch）由起点、长度、角度（theta）描述；
 *   从枝条末端递归长出左右两条子枝，形成树状分形结构。
 * - 生长过程不是一次画完，而是把后续生长任务 push 进 pendingTasks 队列，
 *   由 requestAnimationFrame 循环按 FRAME_FLUSH_INTERVAL 帧间隔逐批执行，
 *   从而形成"从根到梢徐徐生长"的视觉动画。
 * - 三个生长源（seed）在屏幕不同位置随机播根，各自动画。
 */
import type { Branch, Point } from './types'

/**
 * 生成器对外暴露的控制接口：
 * 组件挂载时创建，卸载时调用 dispose 释放资源。
 */
export interface PlumGrowthController {
  /** 画布尺寸变化时重新初始化背景（含重新播种） */
  resize: () => void
  /** 释放资源：取消动画帧、移除监听器、标记已销毁 */
  dispose: () => void
}

/** 根须初始生长迭代次数：前 3 层枝条必然继续生长，保证主干成型 */
const INIT_ITERATIONS = 3
/** 枝条长度上限（像素），避免无限变长 */
const MAX_BRANCH_LENGTH = 12
/** 枝条长度下限（像素），保证末端仍有可渲染的最小长度 */
const MIN_BRANCH_LENGTH = 3
/** 每隔多少帧执行一次待处理队列，控制生长速度 */
export const FRAME_FLUSH_INTERVAL = 14

/**
 * 枝条线条的绘制样式。
 * 使用固定中性银灰半透明线条，配合 CSS 的 mix-blend-mode: difference，
 * 保证主题切换时无需重绘 canvas 也能在深浅背景下保持清晰。
 */
export function getRenderStyle() {
  return {
    /** 线条颜色：半透明银灰 */
    strokeStyle: 'rgba(180, 184, 192, 0.35)',
    /** 线条宽度（像素） */
    lineWidth: 1,
    /** 光晕模糊半径，营造朦胧墨感 */
    shadowBlur: 12,
    /** 光晕颜色 */
    shadowColor: 'rgba(204, 210, 223, 1)',
    /** 端点与转角使用圆角，枝条更柔和 */
    lineCap: 'round' as const,
    lineJoin: 'round' as const,
  }
}

/**
 * 花瓣状粒子的绘制样式。
 * fillBase 是 rgb 三通道值，实际填充时拼成 rgba，透明度由调用方传入。
 */
export function getParticleStyle() {
  return {
    /** 填充色的 rgb 三通道 */
    fillBase: '220, 223, 230',
    /** 默认透明度 */
    alpha: 0.22,
    shadowBlur: 12,
    shadowColor: 'rgba(214, 219, 230, 0.16)',
  }
}

/**
 * 计算三个生长源锚点坐标（屏幕的固定占比位置）。
 * 三个点分别落在左侧中部、右侧上部、右侧下部，
 * 让三株梅花错开分布、不挤在一起。
 */
export function getSeedAnchors(width: number, height: number): Point[] {
  /** 取整辅助，避免产生小数像素点 */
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

/**
 * 判断当前枝条是否应继续分叉生长。
 * - 深度小于 INIT_ITERATIONS 时必然继续（保证主干分叉成型）；
 * - 之后按随机值以 50% 概率决定是否继续，形成参差不齐的自然疏密。
 */
export function shouldGrowBranch(depth: number, randomValue: number): boolean {
  return depth < INIT_ITERATIONS || randomValue < 0.5
}

/**
 * 计算下一级枝条的长度：在父枝长度上做 ±2 像素随机浮动，
 * 并夹在最小 / 最大长度之间，避免枝条骤长骤短。
 */
export function getNextBranchLength(currentLength: number): number {
  return Math.max(
    MIN_BRANCH_LENGTH,
    Math.min(MAX_BRANCH_LENGTH, currentLength + (Math.random() * 4 - 2)),
  )
}

/**
 * 由锚点生成三条初始根枝（长度最小、角度为 0，朝向随后由 spawnRoot 覆盖）。
 */
export function getInitialRootBranches(anchors: Point[]): Branch[] {
  return anchors.map((anchor) => ({
    start: anchor,
    length: MIN_BRANCH_LENGTH,
    theta: 0,
  }))
}

/**
 * 创建梅花生长生成器的工厂函数。
 * @param canvas 目标 canvas 元素
 * @returns 控制接口
 */
export function createPlumGrowth(
  canvas: HTMLCanvasElement,
): PlumGrowthController {
  const context = canvas.getContext('2d')

  // 拿不到 2d 上下文时返回空操作，避免后续空指针
  if (!context) {
    return {
      resize: () => {},
      dispose: () => {},
    }
  }

  /** 待执行的生长任务队列（每条分支的生长都是队列中的一个任务） */
  const pendingTasks: Array<() => void> = []
  /** 当前 requestAnimationFrame 的 id，用于销毁时取消 */
  let animationFrameId = 0
  /** 帧计数器，用于决定何时执行队列任务 */
  let frameCount = 0
  /** 是否已销毁 */
  let disposed = false
  /** 三个生长源锚点（窗口尺寸变化时更新） */
  let anchors = getSeedAnchors(window.innerWidth, window.innerHeight)

  /** 把银灰线条样式应用到 2d 上下文 */
  const applyRenderStyle = () => {
    const renderStyle = getRenderStyle()
    context.strokeStyle = renderStyle.strokeStyle
    context.lineWidth = renderStyle.lineWidth
    context.shadowBlur = renderStyle.shadowBlur
    context.shadowColor = renderStyle.shadowColor
    context.lineCap = renderStyle.lineCap
    context.lineJoin = renderStyle.lineJoin
  }

  /** 在两点间画一条线段 */
  const lineTo = (p1: Point, p2: Point) => {
    context.beginPath()
    context.moveTo(p1.x, p1.y)
    context.lineTo(p2.x, p2.y)
    context.stroke()
  }

  /** 由枝条参数算出末端点坐标（起点 + 长度沿角度方向的偏移） */
  const getEndPoint = (branch: Branch): Point => ({
    x: branch.start.x + branch.length * Math.cos(branch.theta),
    y: branch.start.y + branch.length * Math.sin(branch.theta),
  })

  /** 绘制单根枝条（从起点画到末端） */
  const drawBranch = (branch: Branch) => {
    lineTo(branch.start, getEndPoint(branch))
  }

  /** 绘制一个粒子（半透明圆点，带光晕），用于表现落花感 */
  const drawParticle = (point: Point, radius: number, alpha: number) => {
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

  /**
   * 在枝条末端附近随机散落少量粒子。
   * 枝条足够长（>=5）且有概率触发时才撒，避免全屏粒子过多；
   * 长枝（>8）撒 2 颗，短枝撒 1 颗，位置带随机漂移更自然。
   */
  const scatterParticles = (point: Point, branchLength: number) => {
    if (branchLength < 5 || Math.random() > 0.42) {
      return
    }

    const particleStyle = getParticleStyle()
    const count = branchLength > 8 ? 2 : 1

    for (let index = 0; index < count; index += 1) {
      const drift = Math.random() * 10 - 5
      drawParticle(
        {
          x: point.x + drift,
          y: point.y + (Math.random() * 10 - 5),
        },
        0.45 + Math.random() * 0.95,
        particleStyle.alpha * (0.7 + Math.random() * 0.8),
      )
    }
  }

  /** 在 [min, max) 区间内取随机数 */
  const randomBetween = (min: number, max: number) =>
    min + Math.random() * (max - min)

  /**
   * 递归生长一步：
   * 1. 先绘制当前枝条并在末端撒粒子；
   * 2. 再决定是否向左 / 向右各生长一条子枝；
   * 3. 需要生长的子枝以任务形式 push 进队列，等待动画帧逐批执行，
   *    从而实现"每帧只长一点"的渐进动画。
   */
  const step = (branch: Branch, depth = 0) => {
    const end = getEndPoint(branch)
    drawBranch(branch)
    scatterParticles(end, branch.length)

    // 左子枝：角度向左偏转（theta 减小）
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

    // 右子枝：角度向右偏转（theta 增大）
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

  /**
   * 根据生长源编号取初始朝向角（弧度）。
   * - 0 号（左中部）：接近水平、略微朝上，向左往屏内生长；
   * - 1 号（右上部）：向下朝向屏内（角度约 112°~180°）；
   * - 2 号（右下部）：朝左上方向（角度约 169°~244°）。
   */
  const getInitialTheta = (index: number) => {
    if (index === 0) {
      return randomBetween(-0.85, 0.85)
    }

    if (index === 1) {
      return randomBetween(1.95, 3.15)
    }

    return randomBetween(2.95, 4.25)
  }

  /**
   * 从一个锚点播下一条主根：
   * 起点在锚点附近做小幅纵向抖动，朝向与长度随机，然后开始递归生长。
   */
  const spawnRoot = (anchor: Point, index: number) => {
    const jitter = Math.min(window.innerWidth, window.innerHeight) * 0.03

    // 抖动起点位置，让三株梅花的根部分散一点，避免完全对齐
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

  /** 清空旧队列并重新播种三条主根任务 */
  const seedInitialRoots = () => {
    pendingTasks.length = 0
    getInitialRootBranches(anchors).forEach((branch, index) => {
      pendingTasks.push(() => {
        spawnRoot(branch.start, index)
      })
    })
  }

  /** 取出并执行本帧所有待处理任务（执行前先清空，任务里新增的任务留在下一帧） */
  const flushFrame = () => {
    const tasks = [...pendingTasks]
    pendingTasks.length = 0
    tasks.forEach((task) => task())
  }

  /**
   * 动画主循环：
   * 每帧自增 frameCount，每隔 FRAME_FLUSH_INTERVAL 帧才批量执行一次队列，
   * 从而把整株梅花的生长拉长到多帧完成，形成生长动画。
   */
  const loop = () => {
    if (disposed) {
      return
    }

    animationFrameId = window.requestAnimationFrame(() => {
      frameCount += 1

      // 队列为空说明本次生长全部完成，停止循环等待下次 resize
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

  /**
   * 用新尺寸重绘画布并重新播种：
   * 先重置变换、清空，再按 scale（devicePixelRatio）缩放坐标系，
   * 保证高分屏下线条不模糊。
   */
  const paint = (width: number, height: number, scale: number) => {
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    applyRenderStyle()
    anchors = getSeedAnchors(width, height)
    seedInitialRoots()
  }

  /**
   * 尺寸调整：按 devicePixelRatio 设置 canvas 物理像素尺寸，
   * 同时用 CSS 尺寸铺满窗口，然后重新绘制与播种。
   */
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

  /** 窗口 resize 回调（保存引用以便 dispose 时移除监听） */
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
