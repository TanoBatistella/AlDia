<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Pencil, Plus, Trash2, TriangleAlert } from 'lucide-vue-next'
import MonthPicker from '@/components/ui/MonthPicker.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import CategoryIcon from '@/components/ui/CategoryIcon.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { api, errorMessage } from '@/lib/api'
import { currentMonth } from '@/lib/dates'
import { amountToInput, formatMoney, formatPercent, parseAmount } from '@/lib/format'
import { budgetMessage, STATUS_LABEL } from '@/lib/budget'
import type { BudgetLine, BudgetOverview } from '@/lib/types'
import { confirm } from '@/composables/useConfirm'
import { useLatest } from '@/composables/useLatest'
import { toast } from '@/composables/useToast'
import { dataVersion } from '@/composables/useTransactionEditor'

const month = ref(currentMonth())
const overview = ref<BudgetOverview | null>(null)

const editor = reactive({ open: false, line: null as BudgetLine | null, amount: '', alertAt: 80, error: '', saving: false })

const applyLatest = useLatest()

async function load() {
  try {
    await applyLatest(api<BudgetOverview>('/budgets', { query: { month: month.value } }), (data) => {
      overview.value = data
    })
  } catch (error) {
    toast(errorMessage(error), 'error')
  }
}

watch([month, dataVersion], load, { immediate: true })

const withBudget = computed(() => overview.value?.items.filter((item) => item.budget) ?? [])
const withoutBudget = computed(() => overview.value?.items.filter((item) => !item.budget) ?? [])
const overallPercent = computed(() => {
  const totals = overview.value?.totals
  return totals && totals.budgeted > 0 ? Math.round((totals.spent / totals.budgeted) * 1000) / 10 : 0
})
const overallStatus = computed(() => (overallPercent.value > 100 ? 'over' : overallPercent.value >= 85 ? 'warning' : 'ok'))

function openEditor(line: BudgetLine) {
  Object.assign(editor, {
    open: true,
    line,
    amount: line.budget ? amountToInput(line.budget.amount) : '',
    alertAt: line.budget?.alertAt ?? 80,
    error: '',
  })
}

async function save() {
  const amount = parseAmount(editor.amount)
  if (amount === null) {
    editor.error = 'Ingresá un monto mayor a cero.'
    return
  }
  editor.saving = true
  try {
    await api(`/budgets/${editor.line!.categoryId}`, { method: 'PUT', body: { amount, alertAt: editor.alertAt } })
    toast(`Presupuesto de ${editor.line!.name} guardado`)
    editor.open = false
    await load()
  } catch (error) {
    editor.error = errorMessage(error)
  } finally {
    editor.saving = false
  }
}

async function remove(line: BudgetLine) {
  const accepted = await confirm({
    title: `¿Quitar el presupuesto de ${line.name}?`,
    message: 'Los movimientos no se borran; solo dejás de controlar el límite de esta categoría.',
    confirmLabel: 'Quitar',
  })
  if (!accepted) return
  try {
    await api(`/budgets/${line.categoryId}`, { method: 'DELETE' })
    toast('Presupuesto quitado')
    await load()
  } catch (error) {
    toast(errorMessage(error), 'error')
  }
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">Presupuestos</h1>
        <p class="page-description">Poné un tope mensual por categoría y te avisamos antes de pasarte.</p>
      </div>
      <MonthPicker v-model="month" />
    </header>

    <section class="card overview">
      <div class="overview-numbers">
        <div>
          <p class="overview-label">Gastado en categorías con presupuesto</p>
          <p class="overview-value">
            {{ formatMoney(overview?.totals.spent ?? 0) }}
            <span class="overview-of">de {{ formatMoney(overview?.totals.budgeted ?? 0) }}</span>
          </p>
        </div>
        <span v-if="overview" class="badge" :class="`badge-${overallStatus}`">{{ formatPercent(overallPercent) }}</span>
      </div>
      <ProgressBar :key="month" :percent="overallPercent" :status="overallStatus" label="Avance total de presupuestos" />
      <p v-if="overview && overview.alerts.length" class="overview-alerts">
        <TriangleAlert :size="15" />
        {{ overview.alerts.length === 1 ? '1 categoría necesita atención' : `${overview.alerts.length} categorías necesitan atención` }}
      </p>
    </section>

    <div v-if="!overview" class="grid">
      <div v-for="index in 6" :key="index" class="skeleton" style="height: 150px" />
    </div>

    <template v-else>
      <TransitionGroup tag="div" name="list" class="grid">
        <article v-for="line in withBudget" :key="line.categoryId" class="card budget" :class="line.status">
          <header class="budget-head">
            <CategoryIcon :icon="line.icon" :color="line.color" />
            <div class="budget-title">
              <h3>{{ line.name }}</h3>
              <span class="badge" :class="`badge-${line.status}`">{{ STATUS_LABEL[line.status!] }}</span>
            </div>
            <div class="budget-actions">
              <button type="button" class="icon-btn" :aria-label="`Editar presupuesto de ${line.name}`" @click="openEditor(line)">
                <Pencil :size="16" />
              </button>
              <button type="button" class="icon-btn danger" :aria-label="`Quitar presupuesto de ${line.name}`" @click="remove(line)">
                <Trash2 :size="16" />
              </button>
            </div>
          </header>
          <p class="budget-amounts">
            <strong>{{ formatMoney(line.spent) }}</strong>
            <span>de {{ formatMoney(line.budget!.amount) }}</span>
          </p>
          <ProgressBar :key="`${month}-${line.categoryId}`" :percent="line.percent" :status="line.status" :label="`Presupuesto de ${line.name}`" />
          <footer class="budget-foot">
            <span>{{ budgetMessage(line.spent, line.budget!.amount, formatMoney) }}</span>
            <span>{{ formatPercent(line.percent ?? 0) }} · aviso al {{ line.budget!.alertAt }}%</span>
          </footer>
        </article>
      </TransitionGroup>

      <section v-if="withoutBudget.length" class="card unbudgeted">
        <header class="card-header">
          <div>
            <h2 class="card-title">Sin presupuesto</h2>
            <p class="card-subtitle">Sumá un tope a las categorías que quieras controlar</p>
          </div>
        </header>
        <ul class="unbudgeted-list">
          <li v-for="line in withoutBudget" :key="line.categoryId">
            <CategoryIcon :icon="line.icon" :color="line.color" :size="34" />
            <div class="unbudgeted-info">
              <p class="unbudgeted-name">{{ line.name }}</p>
              <p class="unbudgeted-spent">Este mes: {{ formatMoney(line.spent) }}</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" @click="openEditor(line)">
              <Plus :size="15" /> Definir
            </button>
          </li>
        </ul>
      </section>
    </template>

    <BaseModal
      :open="editor.open"
      :title="editor.line?.budget ? 'Editar presupuesto' : 'Nuevo presupuesto'"
      :description="editor.line ? `Tope mensual para ${editor.line.name}` : ''"
      :width="420"
      @close="editor.open = false"
    >
      <form id="budget-form" class="form" novalidate @submit.prevent="save">
        <label class="field">
          <span class="field-label">Monto por mes</span>
          <input v-model="editor.amount" class="input" inputmode="decimal" placeholder="Ej.: 150.000" autofocus />
        </label>
        <label class="field">
          <span class="field-label">Avisarme al llegar al {{ editor.alertAt }}%</span>
          <input v-model.number="editor.alertAt" type="range" min="50" max="100" step="5" class="range" />
          <span class="field-hint">Cuando gastes ese porcentaje, la categoría aparece como alerta.</span>
        </label>
        <Transition name="fade">
          <p v-if="editor.error" class="form-error" role="alert"><TriangleAlert :size="16" />{{ editor.error }}</p>
        </Transition>
      </form>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="editor.open = false">Cancelar</button>
        <button type="submit" form="budget-form" class="btn btn-primary" :disabled="editor.saving">
          {{ editor.saving ? 'Guardando…' : 'Guardar' }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.overview {
  display: grid;
  gap: 14px;
  padding: 20px 22px;
}

.overview-numbers {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.overview-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-faint);
}

.overview-value {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.overview-of {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-faint);
  letter-spacing: 0;
}

.overview-alerts {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--warning-ink);
}

.grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 16px;
}

.budget {
  display: grid;
  gap: 12px;
  padding: 18px;
  transition:
    border-color 0.3s var(--ease),
    transform 0.3s var(--ease);
}

.budget.over {
  border-color: #f9c7bd;
}

.budget.warning {
  border-color: #f6dfa6;
}

.budget-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.budget-title {
  flex: 1;
  min-width: 0;
  display: grid;
  justify-items: start;
  gap: 4px;
}

.budget-title h3 {
  font-size: 15px;
  font-weight: 750;
}

.budget-actions {
  display: flex;
  gap: 2px;
  align-self: flex-start;
}

.budget-amounts {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
}

.budget-amounts strong {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.budget-amounts span {
  color: var(--text-faint);
  font-size: 13px;
}

.budget-foot {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--text-soft);
}

.unbudgeted-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 4px 16px;
  margin: 0;
  padding: 12px 14px 16px;
  list-style: none;
}

.unbudgeted-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 8px;
  border-radius: 12px;
}

.unbudgeted-info {
  flex: 1;
  min-width: 0;
}

.unbudgeted-name {
  font-weight: 650;
  font-size: 14px;
}

.unbudgeted-spent {
  font-size: 12px;
  color: var(--text-faint);
}

.form {
  display: grid;
  gap: 18px;
}

.range {
  width: 100%;
  accent-color: var(--emerald);
}
</style>
