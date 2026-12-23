<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { progressWidth } from '@/lib/budget'
import type { BudgetStatus } from '@/lib/types'

const props = defineProps<{ percent: number | null; status: BudgetStatus | null; label: string }>()
const mounted = ref(false)
const width = computed(() => (mounted.value ? progressWidth(props.percent) : 0))

onMounted(() => requestAnimationFrame(() => (mounted.value = true)))
</script>

<template>
  <div
    class="track"
    role="progressbar"
    :aria-label="label"
    :aria-valuenow="Math.round(percent ?? 0)"
    aria-valuemin="0"
    aria-valuemax="100"
  >
    <div class="fill" :class="status ?? 'ok'" :style="{ width: `${width}%` }" />
  </div>
</template>

<style scoped>
.track {
  height: 8px;
  border-radius: 999px;
  background: #edf2f1;
  overflow: hidden;
}

.fill {
  height: 100%;
  border-radius: 999px;
  transition:
    width 0.8s var(--ease),
    background-color 0.3s var(--ease);
}

.fill.ok {
  background: var(--emerald);
}

.fill.warning {
  background: var(--amber);
}

.fill.over {
  background: var(--coral);
}
</style>
