import { describe, expect, it } from 'vitest'
import { signUp, useTestApp } from './helpers.js'

describe('autenticación', () => {
  const context = useTestApp({ authAttemptsPerMinute: 5 })

  it('registra una cuenta, abre sesión y crea las categorías iniciales', async () => {
    const session = await signUp(context.app, 'Ana Gómez')
    expect(session.user.name).toBe('Ana Gómez')

    const me = await context.app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie: session.cookie } })
    expect(me.statusCode).toBe(200)
    expect(me.json()).toMatchObject({ id: session.user.id, email: session.user.email })

    const categories = await context.app.inject({
      method: 'GET',
      url: '/api/categories',
      headers: { cookie: session.cookie },
    })
    const names = (categories.json() as { name: string }[]).map((category) => category.name)
    expect(names).toEqual(expect.arrayContaining(['Supermercado', 'Sueldo', 'Viajes']))
  })

  it('no deja registrar dos veces el mismo email, sin importar mayúsculas', async () => {
    const payload = { name: 'Luis', email: 'Repetido@AlDia.test', password: 'clave-segura-123' }
    const first = await context.app.inject({ method: 'POST', url: '/api/auth/register', payload })
    expect(first.statusCode).toBe(201)
    const second = await context.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { ...payload, email: 'repetido@aldia.test' },
    })
    expect(second.statusCode).toBe(409)
    expect(second.json().message).toMatch(/ya hay una cuenta/i)
  })

  it('valida los datos con mensajes en español', async () => {
    const response = await context.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { name: 'Al', email: 'no-es-un-email', password: '123' },
    })
    expect(response.statusCode).toBe(400)
    expect(response.json().message).toBe('El email no es válido.')
  })

  it('inicia sesión con la contraseña correcta y rechaza la incorrecta', async () => {
    const email = 'login@aldia.test'
    await context.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { name: 'Login', email, password: 'clave-segura-123' },
    })

    const wrong = await context.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email, password: 'otra-clave' },
    })
    expect(wrong.statusCode).toBe(401)

    const right = await context.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'LOGIN@aldia.test', password: 'clave-segura-123' },
    })
    expect(right.statusCode).toBe(200)
    const cookie = right.cookies.find((item) => item.name === 'aldia_session')
    expect(cookie?.httpOnly).toBe(true)
  })

  it('pide sesión para los datos privados', async () => {
    const response = await context.app.inject({ method: 'GET', url: '/api/transactions' })
    expect(response.statusCode).toBe(401)
    expect(response.json().message).toMatch(/sesión/)
  })

  it('cierra la sesión borrando la cookie', async () => {
    const response = await context.app.inject({ method: 'POST', url: '/api/auth/logout' })
    expect(response.statusCode).toBe(204)
    expect(response.cookies.find((item) => item.name === 'aldia_session')?.value).toBe('')
  })

  it('frena los intentos repetidos de inicio de sesión', async () => {
    const attempt = () =>
      context.app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: { email: 'nadie@aldia.test', password: 'cualquiera' },
      })
    const responses = []
    for (let index = 0; index < 6; index++) responses.push(await attempt())
    expect(responses.at(-1)?.statusCode).toBe(429)
  })
})
