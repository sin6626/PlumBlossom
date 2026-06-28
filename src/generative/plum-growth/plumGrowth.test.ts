import { describe, expect, it, vi } from 'vitest'

import { createPlumGrowth, getSeedAnchors } from './plumGrowth'

describe('createPlumGrowth', () => {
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
