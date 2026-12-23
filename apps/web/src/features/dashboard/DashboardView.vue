<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChartColumnBig, ChartPie, Crown, Flame, ReceiptText, Tags, TriangleAlert, Wallet } from 'lucide-vue-next'
import '@/lib/charts'
import WelcomeBanner from './WelcomeBanner.vue'
import QuickActions from './QuickActions.vue'
import SummaryCard from './SummaryCard.vue'
import MonthlyChart from './MonthlyChart.vue'
import CategoryDonut from './CategoryDonut.vue'
import TransactionRow from '@/features/transactions/TransactionRow.vue'
import MonthPicker from '@/components/ui/MonthPicker.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import CategoryIcon from '@/components/ui/CategoryIcon.vue'
import { api, errorMessage } from '@/lib/api'
import { currentMonth } from '@/lib/dates'
import { formatMoney, formatMonth, formatPercent } from '@/lib/format'
import { budgetMessage, STATUS_LABEL } from '@/lib/budget'
import type { Dashboard } from '@/lib/types'
import { useAuthStore } from '@/stores/auth'
import { dataVersion, openEditTransaction } from '@/composables/useTransactionEditor'
import { useLatest } from '@/composables/useLatest'
import { toast } from '@/composables/useToast'

const auth = useAuthStore()
const month = ref(currentMonth())
const dashboard = ref<Dashboard | null>(null)
const loading = ref(true)

const applyLatest = useLatest()

async function load() {
  loading.value = true
  try {
    await applyLatest(api<Dashboard>('/dashboard', { query: { month: month.value } }), (data) => {
      dashboard.value = data
    })
  } catch (error) {
    toast(errorMessage(error), 'error')
  } finally {
    loading.value = false
  }
}

watch([month, dataVersion], load, { immediate: true })

const summary = computed(() => dashboard.value?.summary)
const hasExpenses = computed(() => (summary.value?.expenseCount ?? 0) > 0)
const monthName = computed(() => formatMonth(month.value).split(' ')[0]!.toLowerCase())
</script>

<template>
  <div class="page dashboard">
    <div class="top">
      <WelcomeBanner :name="auth.user?.name ?? ''" :alerts="dashboard ? dashboard.alerts.length : null" />
      <QuickActions />
    </div>

    <div class="page-header">
      <div>
        <h2 class="section-title">Resumen de {{ monthName }}</h2>
        <p class="page-description">Tus números del mes, siempre al día.</p>
      </div>
      <MonthPicker v-model="month" />
    </div>

    <div v-if="!dashboard" class="cards">
      <div v-for="index in 4" :key="index" class="skeleton" style="height: 150px" />
    </div>
    <div v-else class="cards">
      <SummaryCard
        label="Gastos este mes"
        tone="mint"
        :icon="ReceiptText"
        :value="summary!.expenseCount"
        :caption="`Ingresos: ${formatMoney(summary!.incomeTotal)}`"
      />
      <SummaryCard
        label="Monto total"
        tone="sky"
        :icon="Wallet"
        :value="summary!.expenseTotal"
        :format="formatMoney"
        :caption="`Balance: ${formatMoney(summary!.balance)}`"
      />
      <SummaryCard
        label="Categoría principal"
        tone="cream"
        :icon="Tags"
        :text="summary!.topCategory?.name ?? 'Sin gastos'"
        :caption="summary!.topCategory ? formatMoney(summary!.topCategory.total) : 'Todavía no hay datos'"
      />
      <SummaryCard
        label="Mayor gasto"
        tone="peach"
        :icon="Crown"
        :value="summary!.largestExpense?.amount ?? 0"
        :format="formatMoney"
        :text="summary!.largestExpense ? undefined : 'Sin gastos'"
        :caption="summary!.largestExpense ? summary!.largestExpense.note || summary!.largestExpense.category.name : 'Todavía no hay datos'"
      />
    </div>

    <div class="charts">
      <section class="card chart-card">
        <header class="card-header">
          <div>
            <h3 class="card-title">Gasto mensual</h3>
            <p class="card-subtitle">Año {{ month.slice(0, 4) }}</p>
          </div>
        </header>
        <div class="chart-body">
          <div v-if="!dashboard" class="skeleton" style="height: 260px" />
          <MonthlyChart v-else :monthly="dashboard.monthly" :selected="month" />
        </div>
      </section>

      <section class="card chart-card">
        <header class="card-header">
          <div>
            <h3 class="card-title">Gastos por categoría</h3>
            <p class="card-subtitle">{{ formatMonth(month) }}</p>
          </div>
        </header>
        <div class="chart-body">
          <div v-if="!dashboard" class="skeleton" style="height: 260px" />
          <CategoryDonut v-else-if="hasExpenses" :categories="dashboard.byCategory" :total="summary!.expenseTotal" />
          <EmptyState v-else :icon="ChartPie" title="Sin gastos este mes" message="Cuando cargues un gasto vas a ver acá cómo se reparte." />
        </div>
      </section>
    </div>

    <div class="bottom">
      <section class="card">
        <header class="card-header">
          <div>
            <h3 class="card-title">Alertas de presupuesto</h3>
            <p class="card-subtitle">Categorías cerca del límite o pasadas</p>
          </div>
          <RouterLink :to="{ name: 'budgets' }" class="btn btn-ghost btn-sm">Ver todos</RouterLink>
        </header>
        <div class="list-body">
          <EmptyState
            v-if="dashboard && dashboard.alerts.length === 0"
            :icon="Flame"
            title="Todo en orden"
            message="Ningún presupuesto está cerca del límite este mes."
          />
          <ul v-else class="alerts">
            <li v-for="alert in dashboard?.alerts ?? []" :key="alert.categoryId" class="alert">
              <div class="alert-head">
                <CategoryIcon :icon="alert.icon" :color="alert.color" :size="34" />
                <div class="alert-info">
                  <p class="alert-name">{{ alert.name }}</p>
                  <p class="alert-detail">
                    {{ formatMoney(alert.spent) }} de {{ formatMoney(alert.budget!.amount) }} ·
                    {{ budgetMessage(alert.spent, alert.budget!.amount, formatMoney) }}
                  </p>
                </div>
                <span class="badge" :class="`badge-${alert.status}`">
                  <TriangleAlert :size="12" />
                  {{ alert.status === 'over' ? STATUS_LABEL.over : formatPercent(alert.percent ?? 0) }}
                </span>
              </div>
              <ProgressBar :percent="alert.percent" :status="alert.status" :label="`Presupuesto de ${alert.name}`" />
            </li>
          </ul>
        </div>
      </section>

      <section class="card">
        <header class="card-header">
          <div>
            <h3 class="card-title">Últimos movimientos</h3>
            <p class="card-subtitle">Lo último que cargaste</p>
          </div>
          <RouterLink :to="{ name: 'transactions' }" class="btn btn-ghost btn-sm">Ver todos</RouterLink>
        </header>
        <div class="list-body">
          <EmptyState
            v-if="dashboard && dashboard.recent.length === 0"
            :icon="ChartColumnBig"
            title="Todavía no hay movimientos"
            message="Cargá tu primer gasto o ingreso con el botón de arriba."
          />
          <ul v-else class="recent">
            <li v-for="transaction in dashboard?.recent ?? []" :key="transaction.id">
              <button type="button" class="recent-item" @click="openEditTransaction(transaction)">
                <TransactionRow :transaction="transaction" />
              </button>
            </li>
          </ul>
        </div>
      </section>
    </div>

    <p v-if="loading && dashboard" class="sr-only" aria-live="polite">Actualizando…</p>
  </div>
</template>

<style scoped>
.top {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
  gap: 20px;
}

.section-title {
  font-size: 20px;
  font-weight: 800;
}

.cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.charts {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: 20px;
}

.chart-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.chart-body {
  flex: 1;
  min-width: 0;
  padding: 16px 22px 22px;
}

.bottom {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.list-body {
  padding: 12px 14px 14px;
}

.alerts,
.recent {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.alert {
  display: grid;
  gap: 10px;
  padding: 12px 8px;
}

.alert + .alert {
  border-top: 1px solid var(--border);
}

.alert-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.alert-info {
  flex: 1;
  min-width: 0;
}

.alert-name {
  font-weight: 700;
  font-size: 14px;
}

.alert-detail {
  font-size: 12px;
  color: var(--text-faint);
}

.recent-item {
  width: 100%;
  padding: 10px 8px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  text-align: left;
  transition: background-color 0.2s var(--ease);
}

.recent-item:hover {
  background: var(--surface-soft);
}

@media (max-width: 1200px) {
  .cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1100px) {
  .top,
  .charts,
  .bottom {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 520px) {
  .cards {
    gap: 12px;
  }

  .cards :deep(.summary) {
    min-height: 128px;
    padding: 16px;
    gap: 16px;
  }

  .cards :deep(.value) {
    font-size: 20px;
  }
}
</style>
