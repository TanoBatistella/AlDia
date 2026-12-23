export type Kind = 'expense' | 'income'
export type BudgetStatus = 'ok' | 'warning' | 'over'

export interface User {
  id: string
  name: string
  email: string
}

export interface CategoryRef {
  id: string
  name: string
  color: string
  icon: string
}

export interface Category extends CategoryRef {
  kind: Kind
  transactionCount: number
}

export interface Transaction {
  id: string
  kind: Kind
  amount: number
  occurredOn: string
  note: string
  category: CategoryRef
}

export interface TransactionInput {
  kind: Kind
  categoryId: string
  amount: number
  occurredOn: string
  note: string
}

export interface TransactionPage {
  items: Transaction[]
  total: number
  page: number
  pageSize: number
  totals: { expense: number; income: number }
}

export interface BudgetLine {
  categoryId: string
  name: string
  color: string
  icon: string
  spent: number
  budget: { amount: number; alertAt: number } | null
  percent: number | null
  status: BudgetStatus | null
  remaining: number | null
}

export interface BudgetOverview {
  month: string
  items: BudgetLine[]
  totals: { budgeted: number; spent: number }
  alerts: BudgetLine[]
}

export interface CategoryTotal extends CategoryRef {
  total: number
  count: number
}

export interface Dashboard {
  month: string
  summary: {
    expenseCount: number
    expenseTotal: number
    incomeTotal: number
    balance: number
    topCategory: CategoryTotal | null
    largestExpense: Transaction | null
  }
  monthly: { month: string; expense: number; income: number }[]
  byCategory: CategoryTotal[]
  alerts: BudgetLine[]
  recent: Transaction[]
}

interface WithCategory {
  categoryId: string
  category: CategoryRef | null
}

export interface CategoryChange extends WithCategory {
  current: number
  previous: number
  delta: number
  deltaPct: number | null
}

export interface Insights {
  month: string
  isCurrentMonth: boolean
  daysElapsed: number
  daysInMonth: number
  totals: {
    current: number
    previousSamePeriod: number
    previousFull: number
    averageLast3: number
    projection: number
    changePct: number | null
  }
  categoryChanges: { increases: CategoryChange[]; decreases: CategoryChange[] }
  growing: (WithCategory & { totals: number[]; growthPct: number; months: string[] })[]
  recurring: (WithCategory & {
    note: string
    averageAmount: number
    months: number
    lastDate: string
    lastAmount: number
    yearlyCost: number
  })[]
  recurringMonthlyTotal: number
  smallExpenses: { threshold: number; count: number; total: number; share: number }
  topExpenses: (WithCategory & { id: string; note: string; amount: number; occurredOn: string })[]
}
