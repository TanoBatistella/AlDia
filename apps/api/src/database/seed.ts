import { addMonths, dayOfMonth, daysInMonth, monthOf, monthsBetween, todayIso } from '../lib/dates.js'
import { hashPassword } from '../features/auth/auth.service.js'
import { createDefaultCategories } from '../features/categories/categories.service.js'
import { withTransaction, type Db } from './pool.js'

export const DEMO_USER = {
  name: 'Tiziano Batistella',
  email: 'tiziano@aldia.test',
  password: 'Yerba-Mate-7351',
}

const DEMO_BUDGETS: { category: string; amount: number; alertAt: number }[] = [
  { category: 'Supermercado', amount: 450000, alertAt: 80 },
  { category: 'Comida afuera', amount: 160000, alertAt: 80 },
  { category: 'Transporte', amount: 230000, alertAt: 85 },
  { category: 'Entretenimiento', amount: 70000, alertAt: 75 },
  { category: 'Ropa', amount: 150000, alertAt: 80 },
  { category: 'Suscripciones', amount: 40000, alertAt: 90 },
]

export interface DemoMovement {
  kind: 'expense' | 'income'
  category: string
  amount: number
  occurredOn: string
  note: string
}

function createRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function buildDemoMovements(today: string): DemoMovement[] {
  const random = createRandom(2026)
  const between = (min: number, max: number) => min + random() * (max - min)
  const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)]!
  const chance = (probability: number) => random() < probability
  const currentMonth = monthOf(today)
  const months = monthsBetween(addMonths(currentMonth, -11), currentMonth)
  const movements: DemoMovement[] = []

  months.forEach((month, index) => {
    const inflation = 1.022 ** (index - 11)
    const calendarMonth = Number(month.slice(5))
    const totalDays = daysInMonth(month)
    const lastDay = month === currentMonth ? dayOfMonth(today) : totalDays
    const winter = [6, 7, 8].includes(calendarMonth)
    const summer = [12, 1, 2].includes(calendarMonth)

    const add = (kind: DemoMovement['kind'], category: string, day: number, amount: number, note: string, step = 10) => {
      const safeDay = Math.min(Math.max(1, Math.round(day)), totalDays)
      if (safeDay > lastDay) return
      movements.push({
        kind,
        category,
        amount: Math.max(step, Math.round(amount / step) * step),
        occurredOn: `${month}-${String(safeDay).padStart(2, '0')}`,
        note,
      })
    }
    const expense = (category: string, day: number, amount: number, note: string, step?: number) =>
      add('expense', category, day, amount, note, step)
    const income = (category: string, day: number, amount: number, note: string) =>
      add('income', category, day, amount, note, 1000)
    const spread = (count: number, build: (day: number) => void) => {
      for (let item = 0; item < count; item++) build(Math.ceil(((item + random()) * totalDays) / count))
    }
    const price = (base: number) => Math.round((base * inflation) / 100) * 100 - 1

    income('Sueldo', 2, 2350000 * inflation, 'Sueldo')
    if (calendarMonth === 6 || calendarMonth === 12) income('Sueldo', 18, 1175000 * inflation, 'Aguinaldo')
    if ([2, 5, 8, 10].includes(calendarMonth)) {
      income(
        'Trabajos extra',
        between(12, 25),
        between(280000, 560000),
        pick(['Diseño de landing para cliente', 'Mantenimiento web', 'Consultoría freelance']),
      )
    }
    if (calendarMonth === 4) income('Ventas', 20, 180000, 'Venta de bicicleta')
    if (calendarMonth === 9) income('Ventas', 11, 95000, 'Venta de monitor usado')

    expense('Vivienda', 5, index < 6 ? 450000 : 560000, 'Alquiler', 1000)
    expense('Vivienda', 10, 98000 * inflation, 'Expensas', 100)
    expense('Servicios', 15, winter ? between(48000, 56000) : summer ? between(42000, 50000) : between(29000, 35000), 'Luz')
    expense('Servicios', 18, winter ? between(36000, 42000) : between(11000, 15000), 'Gas')
    expense('Servicios', 12, price(29900), 'Internet', 1)
    expense('Servicios', 20, price(19500), 'Celular', 1)
    if (calendarMonth % 2 === 0) expense('Servicios', 22, 14500 * inflation, 'Agua')
    expense('Salud', 7, 165000 * inflation, 'Prepaga', 100)
    expense('Salud', 3, 42000 * inflation, 'Gimnasio', 100)
    if (chance(0.6)) expense('Salud', between(4, 26), between(12000, 30000), 'Farmacia')
    if (chance(0.2)) expense('Salud', between(4, 26), between(25000, 45000), 'Consulta médica')
    expense('Suscripciones', 8, price(11999), 'Netflix', 1)
    expense('Suscripciones', 14, price(4999), 'Spotify', 1)
    expense('Suscripciones', 21, price(2999), 'Almacenamiento en la nube', 1)
    if (index >= 8) expense('Suscripciones', 25, price(8999), 'Streaming de fútbol', 1)

    spread(5 + Math.floor(random() * 3), (day) =>
      expense(
        'Supermercado',
        day,
        between(28000, 105000) * inflation,
        pick(['Coto', 'Carrefour', 'Día', 'Chino del barrio', 'Verdulería', 'Carnicería']),
      ),
    )

    const eatingOutTrend = index >= 8 ? (index - 7) * 0.08 + 1 : 1
    const eatingOutCount = index >= 8 ? ([8, 10, 13, 16][index - 8] ?? 8) : 5 + Math.floor(random() * 3)
    spread(eatingOutCount, (day) =>
      expense(
        'Comida afuera',
        day,
        between(12000, 34000) * inflation * eatingOutTrend,
        pick([
          'Delivery de sushi',
          'Pizzería con amigos',
          'Café de especialidad',
          'Almuerzo en la oficina',
          'Hamburguesas',
          'Delivery de empanadas',
          'Helado',
        ]),
      ),
    )
    spread(3 + Math.floor(random() * 4), (day) => expense('Comida afuera', day, between(2500, 6500), 'Kiosco'))

    spread(4, (day) => expense('Transporte', day, 10000 * inflation, 'Carga SUBE', 500))
    spread(2, (day) => expense('Transporte', day, between(48000, 56000) * inflation, 'Nafta'))
    spread(Math.floor(random() * 5), (day) => expense('Transporte', day, between(6000, 16000), 'Viaje en app'))

    spread(2 + Math.floor(random() * 3), (day) =>
      expense(
        'Entretenimiento',
        day,
        between(12000, 45000) * inflation,
        pick(['Cine', 'Recital', 'Salida con amigos', 'Libro', 'Teatro', 'Bowling']),
      ),
    )

    if (chance(winter || calendarMonth === 12 ? 0.9 : 0.45)) {
      expense('Ropa', between(3, 27), between(35000, 120000) * inflation, pick(['Zapatillas', 'Remera', 'Jean', 'Campera', 'Buzo']))
    }

    const technology: Record<number, [string, number]> = {
      3: ['Auriculares inalámbricos', 145000],
      7: ['Celular nuevo', 890000],
      10: ['Teclado mecánico', 98000],
      11: ['Disco SSD', 72000],
    }
    const gadget = technology[calendarMonth]
    if (gadget) expense('Tecnología', 16, gadget[1], gadget[0], 1000)

    if (calendarMonth === 1) {
      expense('Viajes', 4, 128000, 'Micro a la costa', 1000)
      expense('Viajes', 5, 680000, 'Alquiler en la costa', 1000)
      spread(3, (day) => expense('Viajes', Math.min(12, 5 + day / 4), between(35000, 60000), 'Comidas en la costa'))
    }
    if (calendarMonth === 7) {
      expense('Viajes', 2, 380000, 'Pasajes a Bariloche', 1000)
      expense('Viajes', 15, 450000, 'Hotel en Bariloche', 1000)
      expense('Viajes', 17, 120000, 'Excursión al Cerro Catedral', 1000)
    }

    if (calendarMonth >= 3 && calendarMonth <= 11) expense('Educación', 6, 38000 * inflation, 'Curso de inglés', 100)
    if (calendarMonth === 3) expense('Educación', 9, 45000, 'Libros y apuntes')

    expense('Mascotas', 9, 28000 * inflation, 'Alimento para Lola', 100)
    if (chance(0.25)) expense('Mascotas', between(10, 26), between(35000, 55000), 'Veterinaria')

    if (chance(0.7)) expense('Otros', between(14, 20), 18000 * inflation, 'Peluquería', 500)
    if (chance(0.35)) {
      expense('Otros', between(3, 27), between(15000, 50000), pick(['Regalo de cumpleaños', 'Cerrajero', 'Lavadero', 'Ferretería']))
    }
  })

  return movements.sort((a, b) => a.occurredOn.localeCompare(b.occurredOn))
}

export async function seedDemo(db: Db, today = todayIso()) {
  const passwordHash = await hashPassword(DEMO_USER.password)
  const movements = buildDemoMovements(today)

  return withTransaction(db, async (client) => {
    await client.query('DELETE FROM users WHERE lower(email) = $1', [DEMO_USER.email])
    const { rows } = await client.query<{ id: string }>(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_USER.name, DEMO_USER.email, passwordHash],
    )
    const userId = rows[0]!.id
    await createDefaultCategories(client, userId)

    const categories = await client.query<{ id: string; name: string }>(
      'SELECT id, name FROM categories WHERE user_id = $1',
      [userId],
    )
    const categoryId = new Map(categories.rows.map((category) => [category.name, category.id]))
    const idFor = (name: string) => {
      const id = categoryId.get(name)
      if (!id) throw new Error(`La categoría ${name} no existe`)
      return id
    }

    await client.query(
      `INSERT INTO transactions (user_id, category_id, kind, amount, occurred_on, note)
       SELECT $1, * FROM unnest($2::uuid[], $3::movement_kind[], $4::numeric[], $5::date[], $6::text[])`,
      [
        userId,
        movements.map((movement) => idFor(movement.category)),
        movements.map((movement) => movement.kind),
        movements.map((movement) => movement.amount),
        movements.map((movement) => movement.occurredOn),
        movements.map((movement) => movement.note),
      ],
    )

    for (const budget of DEMO_BUDGETS) {
      await client.query('INSERT INTO budgets (user_id, category_id, amount, alert_at) VALUES ($1, $2, $3, $4)', [
        userId,
        idFor(budget.category),
        budget.amount,
        budget.alertAt,
      ])
    }

    return { userId, movements: movements.length }
  })
}

export async function ensureDemo(db: Db): Promise<boolean> {
  const { rowCount } = await db.query('SELECT 1 FROM users WHERE lower(email) = $1', [DEMO_USER.email])
  if (rowCount) return false
  await seedDemo(db)
  return true
}
