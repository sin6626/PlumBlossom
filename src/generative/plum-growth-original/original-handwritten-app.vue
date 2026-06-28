<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';

const el = ref < HTMLCanvasElement > ()
const ctx = computed(() => el.value!.getContext('2d')!)

const WIDTH = 600
const HEIGHT = 600

interface Ponint {
  x: number,
  y: number
}

interface Branch {
  start: Ponint
  length: number
  theta: number
}

const lineTo = (p1: Ponint, p2: Ponint) => {
  ctx.value.beginPath()
  ctx.value.moveTo(p1.x, p1.y)
  ctx.value.lineTo(p2.x, p2.y)
  ctx.value.stroke()
}

const getEndPoint = (b: Branch) => {
  return {
    x: b.start.x + b.length * Math.cos(b.theta),
    y: b.start.y + b.length * Math.sin(b.theta)
  }
}

const drawBranch = (b: Branch) => {
  lineTo(b.start, getEndPoint(b))
}


const init = () => {
  ctx.value.strokeStyle = '#fff'
  step(
    {
      start: { x: WIDTH / 2, y: HEIGHT },
      length: 40,
      theta: -Math.PI / 2
    })
}

const pendingTasks: Function[] = []

const step = (b: Branch, depth = 0) => {
  const end = getEndPoint(b)
  drawBranch(b)

  if (depth < 3 || Math.random() < 0.5) {
    pendingTasks.push(() =>
      step({
        start: end,
        length: b.length + (Math.random() * 10 - 5),
        theta: b.theta - 0.4 * Math.random()
      }, depth + 1))
  }

  if (depth < 3 || Math.random() < 0.5) {
    pendingTasks.push(() =>
      step({
        start: end,
        length: b.length + (Math.random() * 10 - 5),
        theta: b.theta + 0.4 * Math.random()
      }, depth + 1))
  }

}

const frame = () => {
  const tasks = [...pendingTasks]
  pendingTasks.length = 0
  tasks.forEach(fn => fn())
}

let frameCount = 0
const startFrame = () => {
  requestAnimationFrame(() => {
    frameCount++
    if (frameCount % 30 == 0 ) {
      frame()
    }
    startFrame()
  })
}

startFrame()

onMounted(() => {
  init()
})

</script>

<template>
  <canvas ref="el" width="600" height="600" class="border"></canvas>
</template>
