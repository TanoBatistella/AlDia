<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { addMonths, currentMonth } from '@/lib/dates'
import { formatMonth } from '@/lib/format'

const month = defineModel<string>({ required: true })
const isLatest = computed(() => month.value >= currentMonth())
</script>

<template>
  <div class="picker">
    <button type="button" class="icon-btn" aria-label="Mes anterior" @click="month = addMonths(month, -1)">
      <ChevronLeft :size="18" />
    </button>
    <Transition name="fade" mode="out-in">
      <span :key="month" class="label">{{ formatMonth(month) }}</span>
    </Transition>
    <button
      type="button"
      class="icon-btn"
      aria-label="Mes siguiente"
      :disabled="isLatest"
      @click="month = addMonths(month, 1)"
    >
      <ChevronRight :size="18" />
    </button>
  </div>
</template>

<style scoped>
.picker {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.label {
  min-width: 132px;
  text-align: center;
  font-weight: 700;
  font-size: 14px;
}

.icon-btn:disabled {
  opacity: 0.35;
  cursor: default;
  background: transparent;
}
</style>
