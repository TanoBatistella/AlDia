import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api } from '@/lib/api'
import type { Category, Kind } from '@/lib/types'

export interface CategoryDraft {
  kind: Kind
  name: string
  color: string
  icon: string
}

export const useCategoriesStore = defineStore('categories', () => {
  const items = ref<Category[]>([])
  const loaded = ref(false)

  const expenses = computed(() => items.value.filter((category) => category.kind === 'expense'))
  const incomes = computed(() => items.value.filter((category) => category.kind === 'income'))

  function ofKind(kind: Kind) {
    return kind === 'expense' ? expenses.value : incomes.value
  }

  async function load(force = false) {
    if (loaded.value && !force) return items.value
    items.value = await api<Category[]>('/categories')
    loaded.value = true
    return items.value
  }

  async function create(draft: CategoryDraft) {
    const category = await api<Category>('/categories', { method: 'POST', body: draft })
    await load(true)
    return category
  }

  async function update(id: string, draft: Omit<CategoryDraft, 'kind'>) {
    const category = await api<Category>(`/categories/${id}`, { method: 'PATCH', body: draft })
    await load(true)
    return category
  }

  async function remove(id: string, moveTo?: string) {
    await api(`/categories/${id}`, { method: 'DELETE', query: { moveTo } })
    await load(true)
  }

  function reset() {
    items.value = []
    loaded.value = false
  }

  return { items, loaded, expenses, incomes, ofKind, load, create, update, remove, reset }
})
