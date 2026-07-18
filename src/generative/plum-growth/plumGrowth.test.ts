import { describe, expect, it, vi } from 'vitest'

import {
  createPlumGrowth,
  FRAME_FLUSH_INTERVAL,
  getInitialRootBranches,
  getNextBranchLength,
  getParticleStyle,
  getRenderStyle,
  getSeedAnchors,
  shouldGrowBranch,
} from './plumGrowth'

describe('createPlumGrowth', () => {
  it('repaints existing branches with the current theme style', async () => {
    document.documentElement.dataset.theme = 'light'

    let animationFrameCallback: FrameRequestCallback = () => {}
    const strokeSpy = vi.fn()
    const clearRectSpy = vi.fn()
    const canvas = document.createElement('canvas')
    const originalGetContext = canvas.getContext.bind(canvas)
    const context = {
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: strokeSpy,
      clearRect: clearRectSpy,
      save: vi.fn(),
      restore: vi.fn(),
      setTransform: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      strokeStyle: '',
      fillStyle: '',
      shadowColor: '',
      lineWidth: 1,
      shadowBlur: 0,
      lineCap: 'butt',
      lineJoin: 'miter',
    }

    vi.spyOn(canvas, 'getContext').mockImplementation((contextId) => {
      if (contextId !== '2d') {
        return originalGetContext(contextId)
      }

      return context as unknown as CanvasRenderingContext2D
    })

    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0)
    const requestAnimationFrameSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        animationFrameCallback = callback
        return 1
      })
    const cancelAnimationFrameSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {})

    const controller = createPlumGrowth(canvas)

    for (let index = 0; index < FRAME_FLUSH_INTERVAL; index += 1) {
      animationFrameCallback(0)
    }

    expect(strokeSpy).toHaveBeenCalledTimes(3)
    expect(context.strokeStyle).toBe('rgba(88, 74, 60, 0.2)')

    document.documentElement.dataset.theme = 'dark'
    await Promise.resolve()

    expect(clearRectSpy).toHaveBeenCalledTimes(2)
    expect(strokeSpy).toHaveBeenCalledTimes(6)
    expect(context.strokeStyle).toBe('rgba(220, 223, 230, 0.2)')

    controller.dispose()
    delete document.documentElement.dataset.theme
    randomSpy.mockRestore()
    requestAnimationFrameSpy.mockRestore()
    cancelAnimationFrameSpy.mockRestore()
  })

  it('registers resize handling and cleans it up on dispose', () => {
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener')
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener')
    const requestAnimationFrameSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(() => 1)
    const cancelAnimationFrameSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {})

    const controller = createPlumGrowth(document.createElement('canvas'))

    expect(addEventListenerSpy).toHaveBeenCalledWith(
      'resize',
      expect.any(Function),
    )

    controller.dispose()

    expect(removeEventListenerSpy).toHaveBeenCalledWith(
      'resize',
      expect.any(Function),
    )
    expect(cancelAnimationFrameSpy).toHaveBeenCalledWith(1)

    addEventListenerSpy.mockRestore()
    removeEventListenerSpy.mockRestore()
    requestAnimationFrameSpy.mockRestore()
    cancelAnimationFrameSpy.mockRestore()
  })

  it('creates three distributed growth anchors', () => {
    expect(getSeedAnchors(1200, 900)).toEqual([
      { x: 0, y: 396 },
      { x: 1200, y: 144 },
      { x: 1200, y: 684 },
    ])
  })

  it('guarantees growth during init iterations and uses 50 percent chance afterwards', () => {
    expect(shouldGrowBranch(0, 0.99)).toBe(true)
    expect(shouldGrowBranch(1, 0.99)).toBe(true)
    expect(shouldGrowBranch(2, 0.99)).toBe(true)
    expect(shouldGrowBranch(3, 0.49)).toBe(true)
    expect(shouldGrowBranch(3, 0.5)).toBe(false)
  })

  it('caps branch length by the configured max length', () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(1)

    expect(getNextBranchLength(11.5)).toBe(12)

    randomSpy.mockRestore()
  })

  it('creates exactly one initial root per anchor', () => {
    const anchors = getSeedAnchors(1200, 900)

    expect(getInitialRootBranches(anchors)).toHaveLength(3)
  })

  it('uses a slower frame flush interval for gentler growth', () => {
    expect(FRAME_FLUSH_INTERVAL).toBe(14)
  })

  it('uses an ink-like silver glow render style', () => {
    expect(getRenderStyle()).toEqual({
      strokeStyle: 'rgba(220, 223, 230, 0.2)',
      lineWidth: 0.82,
      shadowBlur: 10,
      shadowColor: 'rgba(204, 210, 223, 0.26)',
      lineCap: 'round',
      lineJoin: 'round',
    })
  })

  it('uses a restrained silver particle style', () => {
    expect(getParticleStyle()).toEqual({
      fillBase: '220, 223, 230',
      alpha: 0.24,
      shadowBlur: 12,
      shadowColor: 'rgba(214, 219, 230, 0.18)',
    })
  })

  it('does not draw branches immediately on first paint', () => {
    const strokeSpy = vi.fn()
    const canvas = document.createElement('canvas')
    const originalGetContext = canvas.getContext.bind(canvas)

    vi.spyOn(canvas, 'getContext').mockImplementation((contextId) => {
      if (contextId !== '2d') {
        return originalGetContext(contextId)
      }

      return {
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: strokeSpy,
        clearRect: vi.fn(),
        save: vi.fn(),
        restore: vi.fn(),
        setTransform: vi.fn(),
        strokeStyle: '',
        lineWidth: 1,
      } as unknown as CanvasRenderingContext2D
    })

    const requestAnimationFrameSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(() => 1)
    const cancelAnimationFrameSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {})

    const controller = createPlumGrowth(canvas)

    expect(strokeSpy).not.toHaveBeenCalled()

    controller.dispose()
    requestAnimationFrameSpy.mockRestore()
    cancelAnimationFrameSpy.mockRestore()
  })
})
