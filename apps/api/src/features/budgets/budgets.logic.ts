export type BudgetStatus = 'ok' | 'warning' | 'over'

export function budgetPercent(spent: number, amount: number): number {
  if (amount <= 0) return 0
  return Math.round((spent / amount) * 1000) / 10
}

export function budgetStatus(spent: number, amount: number, alertAt: number): BudgetStatus {
  if (spent > amount) return 'over'
  if (budgetPercent(spent, amount) >= alertAt) return 'warning'
  return 'ok'
}
