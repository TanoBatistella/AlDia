import { describe, expect, it } from 'vitest'
import { useTestApp } from './helpers.js'

describe('límite de intentos por persona', () => {
  const context = useTestApp({ authAttemptsPerMinute: 2, clientIpHeader: 'cf-connecting-ip' })

  const attempt = (headers: Record<string, string>) =>
    context.app
      .inject({
        method: 'POST',
        url: '/api/auth/login',
        headers,
        payload: { email: 'nadie@aldia.test', password: 'incorrecta' },
      })
      .then((response) => response.statusCode)

  it('no se saltea inventando X-Forwarded-For', async () => {
    const statuses: number[] = []
    for (const last of [1, 2, 3]) statuses.push(await attempt({ 'x-forwarded-for': `203.0.113.${last}` }))
    expect(statuses).toEqual([401, 401, 429])
  })

  it('cuenta por separado a cada IP informada por el proxy', async () => {
    const first = { 'cf-connecting-ip': '198.51.100.1' }
    expect([await attempt(first), await attempt(first), await attempt(first)]).toEqual([401, 401, 429])
    expect(await attempt({ 'cf-connecting-ip': '198.51.100.2' })).toBe(401)
  })
})
