<script setup lang="ts">
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import type { ChartData, ChartOptions } from 'chart.js'
import { CHART_COLORS, tooltipStyle } from '@/lib/charts'
import { formatCompactMoney, formatMoney, formatMonth, formatMonthShort } from '@/lib/format'

const props = defineProps<{ monthly: { month: string; expense: number }[]; selected: string }>()

const data = computed<ChartData<'bar'>>(() => ({
  labels: props.monthly.map((item) => formatMonthShort(item.month)),
  datasets: [
    {
      label: 'Gastos',
      data: props.monthly.map((item) => item.expense),
      backgroundColor: props.monthly.map((item) =>
        item.month === props.selected ? CHART_COLORS.emerald : CHART_COLORS.emeraldSoft,
      ),
      hoverBackgroundColor: CHART_COLORS.emerald,
      borderRadius: { topLeft: 6, topRight: 6 },
      borderSkipped: 'bottom',
      maxBarThickness: 34,
      categoryPercentage: 0.7,
      barPercentage: 0.9,
    },
  ],
}))

const options = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      ...tooltipStyle,
      displayColors: false,
      callbacks: {
        title: (items) => formatMonth(props.monthly[items[0]?.dataIndex ?? 0]?.month ?? ''),
        label: (item) => `Gastos: ${formatMoney(Number(item.raw))}`,
      },
    },
  },
  scales: {
    x: { grid: { display: false }, border: { display: false }, ticks: { font: { size: 12 } } },
    y: {
      beginAtZero: true,
      suggestedMax: props.monthly.some((item) => item.expense > 0) ? undefined : 100000,
      border: { display: false },
      grid: { color: CHART_COLORS.grid },
      ticks: { maxTicksLimit: 5, font: { size: 11 }, callback: (value) => formatCompactMoney(Number(value)) },
    },
  },
}))

const tableRows = computed(() => props.monthly.map((item) => [formatMonth(item.month), formatMoney(item.expense)]))
</script>

<template>
  <div class="chart" role="img" :aria-label="`Gasto mensual del año ${selected.slice(0, 4)}`">
    <Bar :data="data" :options="options" />
  </div>
  <table class="sr-only">
    <caption>Gasto por mes</caption>
    <tbody>
      <tr v-for="row in tableRows" :key="row[0]">
        <th scope="row">{{ row[0] }}</th>
        <td>{{ row[1] }}</td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.chart {
  position: relative;
  height: 260px;
}
</style>
