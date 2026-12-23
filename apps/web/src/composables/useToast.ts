import { reactive } from 'vue'

export interface Toast {
  id: number
  message: string
  tone: 'success' | 'error'
}

export const toasts = reactive<Toast[]>([])
let nextId = 1

export function dismissToast(id: number) {
  const index = toasts.findIndex((toast) => toast.id === id)
  if (index >= 0) toasts.splice(index, 1)
}

export function toast(message: string, tone: Toast['tone'] = 'success') {
  const id = nextId++
  toasts.push({ id, message, tone })
  setTimeout(() => dismissToast(id), tone === 'error' ? 5000 : 3200)
}
