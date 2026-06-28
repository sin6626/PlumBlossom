<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

import { createPlumGrowth, type PlumGrowthController } from './plumGrowth'

const canvasRef = ref<HTMLCanvasElement | null>(null)

let controller: PlumGrowthController | null = null

onMounted(() => {
  if (!canvasRef.value) {
    return
  }

  controller = createPlumGrowth(canvasRef.value)
})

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
