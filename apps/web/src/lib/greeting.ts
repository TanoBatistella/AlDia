export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 13) return 'Buen día'
  if (hour >= 13 && hour < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? ''
}

export function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? [words[0]![0], words.at(-1)![0]] : [words[0]?.[0], words[0]?.[1]]
  return letters.filter(Boolean).join('').toUpperCase()
}

export function alertsMessage(count: number): string {
  if (count === 0) return 'Tus presupuestos vienen en orden este mes.'
  if (count === 1) return 'Tenés 1 alerta de presupuesto activa.'
  return `Tenés ${count} alertas de presupuesto activas.`
}
