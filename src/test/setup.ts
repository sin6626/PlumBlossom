/**
 * Vitest 全局测试环境配置（在每个测试文件运行前自动加载）。
 *
 * jsdom 环境缺失浏览器原生 API，这里统一 mock：
 * - canvas 2d 上下文（所有方法为空操作）；
 * - getBoundingClientRect（返回固定 1280x720 尺寸）；
 * - Element.animate / window.matchMedia（用于 View Transition 相关测试）。
 */
import { vi } from 'vitest'

/** 空操作函数，作为 mock 对象的方法实现 */
const noop = () => {}

/** canvas 2d 上下文的 mock：记录调用所需的属性与空方法 */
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

// 让任意 canvas 的 getContext('2d') 都返回 mockContext
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: vi.fn(() => mockContext),
})

// 让 getBoundingClientRect 返回固定视口尺寸，供主题切换原点计算使用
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

// 支持 Element.animate，供原生 View Transition 内部使用
Object.defineProperty(document.documentElement, 'animate', {
  writable: true,
  value: vi.fn(() => ({
    finished: Promise.resolve(),
    cancel: noop,
  })),
})

// 支持 window.matchMedia，默认 prefers-reduced-motion 为 false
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
