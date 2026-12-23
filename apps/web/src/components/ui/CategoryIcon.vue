<script setup lang="ts">
import { computed } from 'vue'
import { iconFor } from '@/lib/icons'

const props = withDefaults(defineProps<{ icon: string; color: string; size?: number }>(), { size: 38 })
const component = computed(() => iconFor(props.icon))
</script>

<template>
  <span
    class="bubble"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      color,
      backgroundColor: `${color}1f`,
    }"
  >
    <component :is="component" :size="Math.round(size * 0.47)" :stroke-width="2.1" />
  </span>
</template>

<style scoped>
.bubble {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 30%;
}

.bubble :deep(svg) {
  display: block;
}
</style>
