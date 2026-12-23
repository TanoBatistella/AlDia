<script setup lang="ts">
import { computed } from 'vue'
import { sparklinePath } from '@/lib/insights'

const props = withDefaults(defineProps<{ values: number[]; color: string; width?: number; height?: number }>(), {
  width: 120,
  height: 40,
})

const path = computed(() => sparklinePath(props.values, props.width, props.height))
const area = computed(() =>
  path.value ? `${path.value} L${props.width - 4} ${props.height} L4 ${props.height} Z` : '',
)
const lastPoint = computed(() => {
  const match = path.value.match(/([\d.]+) ([\d.]+)$/)
  return match ? { x: Number(match[1]), y: Number(match[2]) } : null
})
</script>

<template>
  <svg :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" aria-hidden="true" class="spark">
    <path :d="area" :fill="color" opacity="0.12" />
    <path :d="path" :stroke="color" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="line" />
    <circle v-if="lastPoint" :cx="lastPoint.x" :cy="lastPoint.y" r="4" :fill="color" stroke="#fff" stroke-width="2" />
  </svg>
</template>

<style scoped>
.spark {
  display: block;
  overflow: visible;
}

.line {
  stroke-dasharray: 400;
  stroke-dashoffset: 400;
  animation: draw 1s var(--ease) forwards;
}

@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}
</style>
