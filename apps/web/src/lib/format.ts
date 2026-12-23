const LOCALE = 'es-AR'

const wholePesos = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const pesosWithCents = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const compact = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 })

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

export function formatMoney(value: number): string {
  const hasCents = Math.round(value * 100) % 100 !== 0
  return (hasCents ? pesosWithCents : wholePesos).format(value)
}

export function formatCompactMoney(value: number): string {
  return `$ ${compact.format(value)}`
}

export function formatPercent(value: number, digits = 0): string {
  return `${value.toLocaleString(LOCALE, { maximumFractionDigits: digits })}%`
}

export function formatSignedPercent(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  return `${sign}${formatPercent(Math.abs(value))}`
}

function parts(isoDate: string): [number, number, number] {
  const [year, month, day] = isoDate.split('-').map(Number)
  return [year ?? 1970, month ?? 1, day ?? 1]
}

export function formatDate(isoDate: string): string {
  const [year, month, day] = parts(isoDate)
  return `${day} ${MONTHS[month - 1]!.slice(0, 3)} ${year}`
}

export function formatDayMonth(isoDate: string): string {
  const [, month, day] = parts(isoDate)
  return `${day} ${MONTHS[month - 1]!.slice(0, 3)}`
}

export function formatMonth(month: string): string {
  const [year, monthNumber] = parts(`${month}-01`)
  const name = MONTHS[monthNumber - 1]!
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`
}

export function formatMonthShort(month: string): string {
  const [, monthNumber] = parts(`${month}-01`)
  const name = MONTHS[monthNumber - 1]!.slice(0, 3)
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`
}

export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[$\s]/g, '')
  if (!cleaned) return null
  let normalized = cleaned
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '')
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  const value = Number(normalized)
  return value > 0 ? value : null
}

export function amountToInput(value: number): string {
  return value.toLocaleString(LOCALE, { maximumFractionDigits: 2, useGrouping: true })
}
