<script setup lang="ts">
/**
 * 梅花生长背景组件。
 * 职责：承载一个全屏 canvas，并在挂载时创建生长算法控制器、
 * 卸载时销毁它。背景本身是纯装饰，对辅助技术隐藏（aria-hidden）。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

import { createPlumGrowth, type PlumGrowthController } from './plumGrowth'

/** 指向背景 canvas 元素的引用 */
const canvasRef = ref<HTMLCanvasElement | null>(null)

/** 生长算法控制器实例（组件生命周期内持有） */
let controller: PlumGrowthController | null = null

// 组件挂载后初始化 canvas 生长动画
onMounted(() => {
  if (!canvasRef.value) {
    return
  }

  controller = createPlumGrowth(canvasRef.value)
})

// 组件卸载前释放动画资源，避免内存泄漏与无效的动画循环
onBeforeUnmount(() => {
  controller?.dispose()
  controller = null
})
</script>

<template>
  <div class="plum-background" aria-hidden="true">
    <canvas ref="canvasRef" class="plum-background__canvas"></canvas>
  </div>
</template>
