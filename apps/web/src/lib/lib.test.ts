import { describe, expect, it } from 'vitest'
import {
  formatCompactMoney,
  formatDate,
  formatMoney,
  formatMonth,
  formatSignedPercent,
  parseAmount,
} from './format'
import { addMonths, currentMonth, monthRange, todayIso } from './dates'
import { alertsMessage, firstName, greetingFor, initials } from './greeting'
import { budgetMessage, progressWidth } from './budget'
import { groupTopCategories, sparklinePath, trendTone } from './insights'

const clean = (text: string) => text.replace(/\s/g, ' ')

describe('formato en pesos', () => {
  it('usa separadores argentinos y muestra centavos solo si hay', () => {
    expect(clean(formatMoney(1368943))).toBe('$ 1.368.943')
    expect(clean(formatMoney(25300.5))).toBe('$ 25.300,50')
  })

  it('abrevia montos grandes', () => {
    expect(clean(formatCompactMoney(2_500_000))).toMatch(/^\$ 2,5 ?M/)
  })

  it('formatea fechas y meses en español', () => {
    expect(formatDate('2026-12-03')).toBe('3 dic 2026')
    expect(formatMonth('2026-09')).toBe('Septiembre 2026')
    expect(formatSignedPercent(12.4)).toBe('+12%')
    expect(formatSignedPercent(-8)).toBe('−8%')
  })

  it('entiende montos escritos como se escriben en Argentina', () => {
    expect(parseAmount('12.500')).toBe(12500)
    expect(parseAmount('12.500,50')).toBe(12500.5)
    expect(parseAmount('$ 1.250.000')).toBe(1250000)
    expect(parseAmount('3500.75')).toBe(3500.75)
    expect(parseAmount('0')).toBeNull()
    expect(parseAmount('doce')).toBeNull()
    expect(parseAmount('')).toBeNull()
  })
})

describe('fechas', () => {
  it('calcula meses y rangos', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(monthRange('2026-02')).toEqual({ from: '2026-02-01', to: '2026-02-28' })
    expect(todayIso(new Date(2026, 11, 13, 22, 0))).toBe('2026-12-13')
    expect(currentMonth(new Date(2026, 0, 31))).toBe('2026-01')
  })
})

describe('saludo y textos', () => {
  it('saluda según la hora', () => {
    expect(greetingFor(8)).toBe('Buen día')
    expect(greetingFor(15)).toBe('Buenas tardes')
    expect(greetingFor(22)).toBe('Buenas noches')
    expect(greetingFor(3)).toBe('Buenas noches')
  })

  it('arma nombre e iniciales', () => {
    expect(firstName('Tiziano Batistella')).toBe('Tiziano')
    expect(initials('Tiziano Batistella')).toBe('TB')
    expect(initials('Ana')).toBe('AN')
  })

  it('describe las alertas activas', () => {
    expect(alertsMessage(0)).toMatch(/en orden/)
    expect(alertsMessage(1)).toBe('Tenés 1 alerta de presupuesto activa.')
    expect(alertsMessage(3)).toBe('Tenés 3 alertas de presupuesto activas.')
  })
})

describe('presupuestos', () => {
  it('limita la barra entre 0 y 100', () => {
    expect(progressWidth(140)).toBe(100)
    expect(progressWidth(null)).toBe(0)
    expect(progressWidth(42.5)).toBe(42.5)
  })

  it('explica cuánto queda o cuánto se pasó', () => {
    const format = (value: number) => `$${value}`
    expect(budgetMessage(800, 1000, format)).toBe('Te quedan $200')
    expect(budgetMessage(1200, 1000, format)).toBe('Te pasaste por $200')
    expect(budgetMessage(1000, 1000, format)).toBe('Llegaste justo al límite')
  })
})

describe('análisis', () => {
  it('agrupa las categorías chicas en "Otras"', () => {
    const category = (name: string, total: number) => ({ id: name, name, color: '#000000', icon: 'tag', total, count: 1 })
    const slices = groupTopCategories([category('a', 10), category('b', 50), category('c', 5), category('d', 30)], 2, '#ccc')
    expect(slices.map((slice) => [slice.name, slice.total])).toEqual([
      ['b', 50],
      ['d', 30],
      ['Otras', 15],
    ])
  })

  it('clasifica la tendencia', () => {
    expect(trendTone(12)).toBe('up')
    expect(trendTone(-12)).toBe('down')
    expect(trendTone(1)).toBe('flat')
    expect(trendTone(null)).toBe('flat')
  })

  it('dibuja la línea de tendencia dentro del área', () => {
    expect(sparklinePath([0, 10], 100, 20)).toBe('M4.0 16.0 L96.0 4.0')
    expect(sparklinePath([], 100, 20)).toBe('')
  })
})
