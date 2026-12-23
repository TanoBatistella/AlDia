import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Tooltip,
  type TooltipOptions,
} from 'chart.js'
import { formatMoney } from './format'

Chart.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip)

Chart.defaults.font.family = "'Plus Jakarta Sans Variable', system-ui, sans-serif"
Chart.defaults.color = '#7d8d8b'
Chart.defaults.animation = { duration: 700, easing: 'easeOutQuart' }

export const CHART_COLORS = {
  emerald: '#10b981',
  emeraldSoft: '#a7e9cf',
  grid: '#eef2f1',
  others: '#cbd5d3',
}

export const tooltipStyle: Partial<TooltipOptions<'bar' | 'doughnut'>> = {
  backgroundColor: '#0b2427',
  titleColor: '#ffffff',
  bodyColor: '#dbe7e5',
  padding: 12,
  cornerRadius: 10,
  displayColors: true,
  boxPadding: 6,
  titleFont: { weight: 'bold' },
}

export const moneyLabel = (value: number) => formatMoney(value)
