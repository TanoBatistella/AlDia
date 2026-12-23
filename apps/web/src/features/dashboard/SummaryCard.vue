<script setup lang="ts">
import { computed, toRef, type Component } from 'vue'
import { useCountUp } from '@/composables/useCountUp'

const props = defineProps<{
  label: string
  icon: Component
  tone: 'mint' | 'sky' | 'cream' | 'peach'
  value?: number
  format?: (value: number) => string
  text?: string
  caption?: string
}>()

const animated = useCountUp(toRef(() => props.value ?? 0))
const display = computed(() => {
  if (props.text !== undefined) return props.text
  const format = props.format ?? ((value: number) => Math.round(value).toLocaleString('es-AR'))
  const target = props.value ?? 0
  return format(Math.abs(animated.value - target) < 0.5 ? target : Math.round(animated.value))
})
</script>

<template>
  <article class="summary" :class="tone">
    <span class="icon"><component :is="icon" :size="18" /></span>
    <div class="body">
      <p class="label">{{ label }}</p>
      <p class="value" :title="display">{{ display }}</p>
      <p v-if="caption" class="caption">{{ caption }}</p>
    </div>
  </article>
</template>

<style scoped>
.summary {
  position: relative;
  display: grid;
  gap: 26px;
  align-content: space-between;
  min-height: 150px;
  padding: 20px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 0.6);
  box-shadow: var(--shadow-sm);
  transition:
    transform 0.3s var(--ease),
    box-shadow 0.3s var(--ease);
}

.summary:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow);
}

.summary::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgb(255 255 255 / 0.55) 1px, transparent 1px);
  background-size: 9px 9px;
  mask-image: linear-gradient(135deg, #000 0%, transparent 40%);
  pointer-events: none;
}

.mint {
  background: linear-gradient(135deg, var(--mint-b), var(--mint-a));
  color: var(--mint-ink);
}

.sky {
  background: linear-gradient(135deg, var(--sky-b), var(--sky-a));
  color: var(--sky-ink);
}

.cream {
  background: linear-gradient(135deg, var(--cream-b), var(--cream-a));
  color: var(--cream-ink);
}

.peach {
  background: linear-gradient(135deg, var(--peach-b), var(--peach-a));
  color: var(--peach-ink);
}

.icon {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  background: rgb(255 255 255 / 0.6);
}

.body {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.label {
  font-size: 13px;
  font-weight: 650;
  opacity: 0.85;
}

.value {
  margin-top: 4px;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.caption {
  margin-top: 2px;
  font-size: 12px;
  opacity: 0.75;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
