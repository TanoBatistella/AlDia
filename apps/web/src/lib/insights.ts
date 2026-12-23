import type { CategoryTotal } from './types'

export interface Slice {
  name: string
  color: string
  total: number
}

export function groupTopCategories(categories: CategoryTotal[], limit: number, othersColor: string): Slice[] {
  const sorted = [...categories].sort((a, b) => b.total - a.total)
  const top = sorted.slice(0, limit).map(({ name, color, total }) => ({ name, color, total }))
  const rest = sorted.slice(limit).reduce((sum, category) => sum + category.total, 0)
  return rest > 0 ? [...top, { name: 'Otras', color: othersColor, total: rest }] : top
}

export function trendTone(changePct: number | null): 'up' | 'down' | 'flat' {
  if (changePct === null || Math.abs(changePct) < 3) return 'flat'
  return changePct > 0 ? 'up' : 'down'
}

export function sparklinePath(values: number[], width: number, height: number, padding = 4): string {
  if (values.length === 0) return ''
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1
  const step = values.length > 1 ? (width - padding * 2) / (values.length - 1) : 0
  return values
    .map((value, index) => {
      const x = padding + index * step
      const y = height - padding - ((value - min) / range) * (height - padding * 2)
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
}
