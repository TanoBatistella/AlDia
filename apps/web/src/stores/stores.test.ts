import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { api, ApiError, buildUrl, onUnauthorized } from '@/lib/api'
import { confirm, confirmState, settleConfirm } from '@/composables/useConfirm'
import { useLatest } from '@/composables/useLatest'
import { useAuthStore } from './auth'
import { useCategoriesStore } from './categories'

function mockFetch(responses: { status: number; body?: unknown }[]) {
  const fetchMock = vi.fn()
  for (const response of responses) {
    fetchMock.mockResolvedValueOnce({
      ok: response.status < 400,
      status: response.status,
      json: async () => response.body ?? {},
    })
  }
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => setActivePinia(createPinia()))
afterEach(() => vi.unstubAllGlobals())

describe('cliente de la API', () => {
  it('arma la URL sin parámetros vacíos', () => {
    expect(buildUrl('/transactions', { q: 'café', kind: '', page: 2, categoryId: undefined })).toBe(
      '/api/transactions?q=caf%C3%A9&page=2',
    )
  })

  it('devuelve el mensaje del servidor y avisa cuando vence la sesión', async () => {
    const handler = vi.fn()
    onUnauthorized(handler)
    mockFetch([{ status: 401, body: { message: 'Tu sesión venció.' } }])
    await expect(api('/transactions')).rejects.toMatchObject({ status: 401, message: 'Tu sesión venció.' })
    expect(handler).toHaveBeenCalledOnce()
  })

  it('explica cuando no hay conexión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const error: unknown = await api('/dashboard').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).message).toMatch(/conectarnos/)
  })
})

describe('sesión', () => {
  it('recupera la sesión una sola vez y la limpia al salir', async () => {
    const fetchMock = mockFetch([
      { status: 200, body: { id: '1', name: 'Tiziano Batistella', email: 't@aldia.test' } },
      { status: 204 },
    ])
    const auth = useAuthStore()
    await auth.restore()
    await auth.restore()
    expect(auth.isAuthenticated).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await auth.logout()
    expect(auth.user).toBeNull()
  })

  it('toma un 401 inicial como "sin sesión"', async () => {
    mockFetch([{ status: 401, body: { message: 'Sin sesión' } }])
    const auth = useAuthStore()
    await expect(auth.restore()).resolves.toBeNull()
    expect(auth.checked).toBe(true)
  })

  it('vuelve a consultar la sesión si la primera vez falló la conexión', async () => {
    const auth = useAuthStore()
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(auth.restore()).rejects.toThrow(/conectarnos/)

    mockFetch([{ status: 200, body: { id: '1', name: 'Tiziano Batistella', email: 't@aldia.test' } }])
    await auth.restore()
    expect(auth.isAuthenticated).toBe(true)
  })
})

describe('pedidos superpuestos', () => {
  it('descarta la respuesta vieja aunque llegue última', async () => {
    const applyLatest = useLatest()
    const applied: string[] = []
    let resolveOld = (_value: string) => {}
    const old = new Promise<string>((resolve) => (resolveOld = resolve))
    const first = applyLatest(old, (value) => applied.push(value))
    await applyLatest(Promise.resolve('nueva'), (value) => applied.push(value))
    resolveOld('vieja')
    await first
    expect(applied).toEqual(['nueva'])
  })
})

describe('categorías', () => {
  it('separa gastos e ingresos', async () => {
    mockFetch([
      {
        status: 200,
        body: [
          { id: 'a', kind: 'expense', name: 'Súper', color: '#10b981', icon: 'tag', transactionCount: 2 },
          { id: 'b', kind: 'income', name: 'Sueldo', color: '#10b981', icon: 'tag', transactionCount: 1 },
        ],
      },
    ])
    const store = useCategoriesStore()
    await store.load()
    expect(store.ofKind('expense').map((item) => item.name)).toEqual(['Súper'])
    expect(store.incomes.map((item) => item.name)).toEqual(['Sueldo'])
  })
})

describe('confirmaciones propias', () => {
  it('resuelve según el botón elegido', async () => {
    const accepted = confirm({ title: '¿Borrar?', message: 'No se puede deshacer.' })
    expect(confirmState.open).toBe(true)
    expect(confirmState.confirmLabel).toBe('Confirmar')
    settleConfirm(true)
    await expect(accepted).resolves.toBe(true)
    expect(confirmState.open).toBe(false)

    const first = confirm({ title: 'Uno', message: '' })
    const second = confirm({ title: 'Dos', message: '' })
    await expect(first).resolves.toBe(false)
    settleConfirm(false)
    await expect(second).resolves.toBe(false)
  })
})
