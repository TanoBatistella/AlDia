<script setup lang="ts">
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import type { ChartData, ChartOptions } from 'chart.js'
import { CHART_COLORS, tooltipStyle } from '@/lib/charts'
import { formatMoney, formatPercent } from '@/lib/format'
import { groupTopCategories } from '@/lib/insights'
import type { CategoryTotal } from '@/lib/types'

const props = defineProps<{ categories: CategoryTotal[]; total: number }>()

const slices = computed(() => groupTopCategories(props.categories, 5, CHART_COLORS.others))

const data = computed<ChartData<'doughnut'>>(() => ({
  labels: slices.value.map((slice) => slice.name),
  datasets: [
    {
      data: slices.value.map((slice) => slice.total),
      backgroundColor: slices.value.map((slice) => slice.color),
      borderColor: '#ffffff',
      borderWidth: 2,
      hoverOffset: 6,
    },
  ],
}))

const options = computed<ChartOptions<'doughnut'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '72%',
  layout: { padding: 6 },
  plugins: {
    legend: { display: false },
    tooltip: {
      ...tooltipStyle,
      callbacks: {
        label: (item) => {
          const value = Number(item.raw)
          return ` ${item.label}: ${formatMoney(value)} (${formatPercent((value / props.total) * 100)})`
        },
      },
    },
  },
}))
</script>

<template>
  <div class="donut">
    <div class="chart" role="img" aria-label="Gastos por categoría del mes">
      <Doughnut :data="data" :options="options" />
      <div class="center">
        <span class="center-label">Total</span>
        <span class="center-value">{{ formatMoney(total) }}</span>
      </div>
    </div>
    <ul class="legend">
      <li v-for="slice in slices" :key="slice.name">
        <span class="dot" :style="{ backgroundColor: slice.color }" />
        <span class="name">{{ slice.name }}</span>
        <span class="share">{{ formatPercent((slice.total / total) * 100) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.donut {
  display: grid;
  gap: 18px;
}

.chart {
  position: relative;
  height: 210px;
}

.center {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  text-align: center;
  pointer-events: none;
}

.center-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-faint);
}

.center-value {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.legend {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 16px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
}

.legend li {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex-shrink: 0;
}

.name {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-soft);
}

.share {
  font-weight: 700;
}

@media (max-width: 420px) {
  .legend {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
