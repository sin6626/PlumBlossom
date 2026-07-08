import { vi } from 'vitest'

const noop = () => {}

const mockContext = {
  beginPath: noop,
  moveTo: noop,
  lineTo: noop,
  stroke: noop,
  arc: noop,
  fill: noop,
  clearRect: noop,
  save: noop,
  restore: noop,
  setTransform: noop,
  strokeStyle: '',
  lineWidth: 1,
}

Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: vi.fn(() => mockContext),
})

Object.defineProperty(HTMLCanvasElement.prototype, 'getBoundingClientRect', {
  value: vi.fn(() => ({
    width: 1280,
    height: 720,
    top: 0,
    left: 0,
    bottom: 720,
    right: 1280,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  })),
})

Object.defineProperty(document.documentElement, 'animate', {
  writable: true,
  value: vi.fn(() => ({
    finished: Promise.resolve(),
    cancel: noop,
  })),
})

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: noop,
    removeListener: noop,
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: vi.fn(),
  })),
})
