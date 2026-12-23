import type { BudgetStatus } from './types'

export const STATUS_LABEL: Record<BudgetStatus, string> = {
  ok: 'En orden',
  warning: 'Cerca del límite',
  over: 'Excedido',
}

export function progressWidth(percent: number | null): number {
  if (percent === null || Number.isNaN(percent)) return 0
  return Math.min(100, Math.max(0, percent))
}

export function budgetMessage(spent: number, amount: number, format: (value: number) => string): string {
  const remaining = amount - spent
  if (remaining < 0) return `Te pasaste por ${format(-remaining)}`
  if (remaining === 0) return 'Llegaste justo al límite'
  return `Te quedan ${format(remaining)}`
}
