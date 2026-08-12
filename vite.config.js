/**
 * Vite 配置：
 * - 集成 Vue 插件与 Tailwind CSS v4 插件；
 * - test 字段为 Vitest 配置：使用 jsdom 环境 + 全局测试 setup。
 */
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
