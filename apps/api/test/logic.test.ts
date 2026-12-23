import { describe, expect, it } from 'vitest'
import { budgetPercent, budgetStatus } from '../src/features/budgets/budgets.logic.js'
import {
  compareCategories,
  detectGrowing,
  detectRecurring,
  normalizeNote,
  percentChange,
  projectMonthTotal,
  summarizeSmallExpenses,
} from '../src/features/insights/insights.logic.js'
import { addMonths, daysInMonth, monthRange, monthsBetween, todayIso } from '../src/lib/dates.js'

describe('fechas', () => {
  it('suma meses cruzando años', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(addMonths('2026-11', 3)).toBe('2027-02')
  })

  it('conoce los días de cada mes y arma rangos', () => {
    expect(daysInMonth('2028-02')).toBe(29)
    expect(monthRange('2026-04')).toEqual({ from: '2026-04-01', to: '2026-04-30' })
    expect(monthsBetween('2026-11', '2027-01')).toEqual(['2026-11', '2026-12', '2027-01'])
  })

  it('usa la hora de Argentina para el día de hoy', () => {
    expect(todayIso(new Date('2026-12-14T02:00:00Z'))).toBe('2026-12-13')
  })
})

describe('presupuestos', () => {
  it('marca aviso y exceso', () => {
    expect(budgetPercent(85000, 100000)).toBe(85)
    expect(budgetStatus(50000, 100000, 80)).toBe('ok')
    expect(budgetStatus(80000, 100000, 80)).toBe('warning')
    expect(budgetStatus(100000, 100000, 80)).toBe('warning')
    expect(budgetStatus(100001, 100000, 80)).toBe('over')
  })
})

describe('análisis de gastos', () => {
  it('calcula variaciones porcentuales sin dividir por cero', () => {
    expect(percentChange(120, 100)).toBe(20)
    expect(percentChange(50, 0)).toBeNull()
  })

  it('proyecta el total del mes', () => {
    expect(projectMonthTotal(100000, 10, 30)).toBe(300000)
    expect(projectMonthTotal(5000, 0, 30)).toBe(5000)
  })

  it('normaliza notas para agrupar', () => {
    expect(normalizeNote('  Curso   de INGLÉS ')).toBe('curso de ingles')
  })

  it('ordena las categorías por lo que más subió', () => {
    const changes = compareCategories(
      new Map([
        ['a', 300],
        ['b', 100],
      ]),
      new Map([
        ['a', 100],
        ['c', 50],
      ]),
    )
    expect(changes.map((change) => change.categoryId)).toEqual(['a', 'b', 'c'])
    expect(changes[0]).toMatchObject({ delta: 200, deltaPct: 200 })
    expect(changes[1]?.deltaPct).toBeNull()
  })

  it('detecta categorías que crecen tres meses seguidos', () => {
    const growing = detectGrowing([
      { categoryId: 'sube', totals: [10, 100, 120, 150] },
      { categoryId: 'estable', totals: [100, 100, 101, 102] },
      { categoryId: 'baja', totals: [100, 90, 80] },
    ])
    expect(growing).toEqual([{ categoryId: 'sube', totals: [10, 100, 120, 150], growthPct: 50 }])
  })

  it('detecta gastos recurrentes y descarta los variables', () => {
    const movement = (note: string, occurredOn: string, amount: number) => ({
      categoryId: 'cat',
      note,
      occurredOn,
      amount,
    })
    const recurring = detectRecurring([
      movement('Netflix', '2026-09-08', 11000),
      movement('netflix ', '2026-10-08', 11500),
      movement('Netflix', '2026-11-08', 12000),
      movement('Coto', '2026-09-03', 20000),
      movement('Coto', '2026-10-03', 90000),
      movement('Coto', '2026-11-03', 45000),
      movement('Café', '2026-11-01', 3000),
      movement('Café', '2026-11-02', 3000),
      movement('Café', '2026-11-03', 3000),
      movement('', '2026-11-03', 3000),
    ])
    expect(recurring).toHaveLength(1)
    expect(recurring[0]).toMatchObject({ note: 'Netflix', months: 3, averageAmount: 11500, yearlyCost: 138000 })
  })

  it('suma los gastos chicos', () => {
    const summary = summarizeSmallExpenses(
      [
        { categoryId: 'a', note: '', occurredOn: '2026-11-01', amount: 2000 },
        { categoryId: 'a', note: '', occurredOn: '2026-11-02', amount: 8000 },
        { categoryId: 'a', note: '', occurredOn: '2026-11-03', amount: 90000 },
      ],
      15000,
    )
    expect(summary).toEqual({ threshold: 15000, count: 2, total: 10000, share: 10 })
  })
})
