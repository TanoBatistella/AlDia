import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, ApiError } from '@/lib/api'
import type { User } from '@/lib/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const checked = ref(false)
  const isAuthenticated = computed(() => user.value !== null)

  async function restore() {
    if (checked.value) return user.value
    try {
      user.value = await api<User>('/auth/me')
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error
      user.value = null
    }
    checked.value = true
    return user.value
  }

  async function login(email: string, password: string) {
    user.value = await api<User>('/auth/login', { method: 'POST', body: { email, password } })
    checked.value = true
  }

  async function register(name: string, email: string, password: string) {
    user.value = await api<User>('/auth/register', { method: 'POST', body: { name, email, password } })
    checked.value = true
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined)
    clear()
  }

  function clear() {
    user.value = null
    checked.value = true
  }

  return { user, checked, isAuthenticated, restore, login, register, logout, clear }
})
