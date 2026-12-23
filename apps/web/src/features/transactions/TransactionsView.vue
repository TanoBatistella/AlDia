<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, Plus, Search, SearchX, X } from 'lucide-vue-next'
import TransactionRow from './TransactionRow.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { api, errorMessage } from '@/lib/api'
import { monthRange, currentMonth, addMonths } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import type { Kind, Transaction, TransactionPage } from '@/lib/types'
import { useCategoriesStore } from '@/stores/categories'
import { confirm } from '@/composables/useConfirm'
import { useLatest } from '@/composables/useLatest'
import { toast } from '@/composables/useToast'
import {
  dataVersion,
  notifyDataChanged,
  openEditTransaction,
  openNewTransaction,
} from '@/composables/useTransactionEditor'

const PAGE_SIZE = 15
const categories = useCategoriesStore()

const filters = reactive({
  q: '',
  kind: '' as Kind | '',
  categoryId: '',
  from: '',
  to: '',
  sort: 'date_desc',
})
const search = ref('')
const page = ref(1)
const result = ref<TransactionPage | null>(null)
const loading = ref(false)

const categoryOptions = computed(() => (filters.kind ? categories.ofKind(filters.kind) : categories.items))
const totalPages = computed(() => Math.max(1, Math.ceil((result.value?.total ?? 0) / PAGE_SIZE)))
const hasFilters = computed(
  () => Boolean(filters.q || filters.kind || filters.categoryId || filters.from || filters.to),
)

const presets = [
  { label: 'Este mes', range: () => monthRange(currentMonth()) },
  { label: 'Mes pasado', range: () => monthRange(addMonths(currentMonth(), -1)) },
  {
    label: 'Últimos 3 meses',
    range: () => ({ from: monthRange(addMonths(currentMonth(), -2)).from, to: monthRange(currentMonth()).to }),
  },
]

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => (filters.q = value.trim()), 300)
})

watch(
  () => filters.kind,
  () => {
    if (filters.categoryId && !categoryOptions.value.some((category) => category.id === filters.categoryId)) {
      filters.categoryId = ''
    }
  },
)

const applyLatest = useLatest()

async function load() {
  loading.value = true
  try {
    const query = { ...filters, page: page.value, pageSize: PAGE_SIZE }
    await applyLatest(api<TransactionPage>('/transactions', { query }), (data) => {
      result.value = data
      if (data.items.length === 0 && page.value > 1) page.value = totalPages.value
    })
  } catch (error) {
    toast(errorMessage(error), 'error')
  } finally {
    loading.value = false
  }
}

watch(filters, () => {
  if (page.value !== 1) page.value = 1
  else void load()
})
watch([page, dataVersion], load, { immediate: true })

function applyPreset(range: { from: string; to: string }) {
  Object.assign(filters, range)
}

function clearFilters() {
  search.value = ''
  Object.assign(filters, { q: '', kind: '', categoryId: '', from: '', to: '' })
}

async function remove(transaction: Transaction) {
  const accepted = await confirm({
    title: '¿Borrar este movimiento?',
    message: `Vas a borrar "${transaction.note || transaction.category.name}" por ${formatMoney(transaction.amount)}. No se puede deshacer.`,
    confirmLabel: 'Borrar',
  })
  if (!accepted) return
  try {
    await api(`/transactions/${transaction.id}`, { method: 'DELETE' })
    toast('Movimiento borrado')
    void categories.load(true)
    notifyDataChanged()
  } catch (error) {
    toast(errorMessage(error), 'error')
  }
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">Movimientos</h1>
        <p class="page-description">Buscá, filtrá y editá todos tus gastos e ingresos.</p>
      </div>
      <button type="button" class="btn btn-primary" @click="openNewTransaction(filters.kind || 'expense')">
        <Plus :size="18" /> Nuevo movimiento
      </button>
    </header>

    <section class="card filters">
      <div class="search">
        <Search :size="18" class="search-icon" />
        <input v-model="search" class="input" type="search" placeholder="Buscar por nota o categoría" aria-label="Buscar" />
      </div>

      <div class="segmented" role="group" aria-label="Tipo">
        <button type="button" :aria-pressed="filters.kind === ''" @click="filters.kind = ''">Todos</button>
        <button type="button" :aria-pressed="filters.kind === 'expense'" @click="filters.kind = 'expense'">Gastos</button>
        <button type="button" :aria-pressed="filters.kind === 'income'" @click="filters.kind = 'income'">Ingresos</button>
      </div>

      <select v-model="filters.categoryId" class="input" aria-label="Categoría">
        <option value="">Todas las categorías</option>
        <option v-for="category in categoryOptions" :key="category.id" :value="category.id">{{ category.name }}</option>
      </select>

      <div class="dates">
        <input v-model="filters.from" type="date" class="input" aria-label="Desde" />
        <span class="dates-sep">a</span>
        <input v-model="filters.to" type="date" class="input" aria-label="Hasta" />
      </div>

      <select v-model="filters.sort" class="input" aria-label="Orden">
        <option value="date_desc">Más recientes</option>
        <option value="date_asc">Más antiguos</option>
        <option value="amount_desc">Mayor monto</option>
        <option value="amount_asc">Menor monto</option>
      </select>

      <div class="chips">
        <button
          v-for="preset in presets"
          :key="preset.label"
          type="button"
          class="chip"
          :class="{ active: filters.from === preset.range().from && filters.to === preset.range().to }"
          @click="applyPreset(preset.range())"
        >
          {{ preset.label }}
        </button>
        <Transition name="fade">
          <button v-if="hasFilters" type="button" class="chip clear" @click="clearFilters">
            <X :size="14" /> Limpiar filtros
          </button>
        </Transition>
      </div>
    </section>

    <div class="totals">
      <div class="total">
        <span class="total-label">Resultados</span>
        <span class="total-value">{{ result?.total ?? '—' }}</span>
      </div>
      <div class="total">
        <span class="total-label">Gastos</span>
        <span class="total-value">{{ result ? formatMoney(result.totals.expense) : '—' }}</span>
      </div>
      <div class="total">
        <span class="total-label">Ingresos</span>
        <span class="total-value amount-income">{{ result ? formatMoney(result.totals.income) : '—' }}</span>
      </div>
    </div>

    <section class="card list" :class="{ busy: loading && result }">
      <template v-if="!result">
        <div v-for="index in 6" :key="index" class="skeleton row-skeleton" />
      </template>
      <EmptyState
        v-else-if="result.items.length === 0"
        :icon="SearchX"
        title="No encontramos movimientos"
        :message="hasFilters ? 'Probá con otros filtros o limpiá la búsqueda.' : 'Cargá tu primer gasto para empezar.'"
      />
      <TransitionGroup v-else tag="ul" name="list" class="items">
        <li v-for="transaction in result.items" :key="transaction.id" class="item">
          <TransactionRow :transaction="transaction" actions @edit="openEditTransaction" @remove="remove" />
        </li>
      </TransitionGroup>

      <footer v-if="result && totalPages > 1" class="pager">
        <button type="button" class="btn btn-secondary btn-sm" :disabled="page === 1" @click="page--">
          <ChevronLeft :size="16" /> Anterior
        </button>
        <span class="pager-info">Página {{ page }} de {{ totalPages }}</span>
        <button type="button" class="btn btn-secondary btn-sm" :disabled="page >= totalPages" @click="page++">
          Siguiente <ChevronRight :size="16" />
        </button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: minmax(220px, 1.4fr) auto minmax(170px, 1fr) minmax(260px, 1.2fr) minmax(150px, 0.8fr);
  gap: 12px;
  align-items: center;
  padding: 16px;
}

.search {
  position: relative;
}

.filters .segmented {
  justify-self: start;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-faint);
  pointer-events: none;
}

.search .input {
  padding-left: 42px;
}

.dates {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dates .input {
  flex: 1 1 0;
  min-width: 0;
}

.dates-sep {
  color: var(--text-faint);
  font-size: 13px;
}

.chips {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-soft);
  font-size: 13px;
  font-weight: 600;
  transition:
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease),
    color 0.2s var(--ease);
}

.chip:hover {
  border-color: var(--border-strong);
  color: var(--text);
}

.chip.active {
  background: var(--success-soft);
  border-color: #a7e9cf;
  color: var(--teal-800);
}

.chip.clear {
  border-style: dashed;
}

.totals {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.total {
  display: grid;
  gap: 2px;
  padding: 14px 18px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
}

.total-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-faint);
}

.total-value {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.list {
  padding: 8px;
  transition: opacity 0.2s var(--ease);
}

.list.busy {
  opacity: 0.6;
}

.items {
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  padding: 12px;
  border-radius: 12px;
  transition: background-color 0.2s var(--ease);
}

.item:hover {
  background: var(--surface-soft);
}

.row-skeleton {
  height: 58px;
  margin: 6px;
}

.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 8px 4px;
  border-top: 1px solid var(--border);
  margin-top: 6px;
}

.pager-info {
  font-size: 13px;
  color: var(--text-soft);
}

@media (max-width: 1520px) {
  .filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .search {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .filters {
    grid-template-columns: minmax(0, 1fr);
  }

  .segmented {
    width: 100%;
  }

  .segmented button {
    flex: 1;
  }

  .totals {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .total {
    padding: 10px 12px;
  }

  .total:first-child {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .total-value {
    font-size: 15px;
  }

  .item {
    padding: 10px 6px;
  }

  .item :deep(.actions) {
    flex-direction: column;
  }
}
</style>
