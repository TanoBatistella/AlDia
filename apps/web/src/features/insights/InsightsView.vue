<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowDownRight, ArrowUpRight, Coins, Minus, Repeat, Sparkles, TrendingUp } from 'lucide-vue-next'
import MonthPicker from '@/components/ui/MonthPicker.vue'
import CategoryIcon from '@/components/ui/CategoryIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SparkLine from './SparkLine.vue'
import { api, errorMessage } from '@/lib/api'
import { currentMonth } from '@/lib/dates'
import { formatDayMonth, formatMoney, formatMonth, formatMonthShort, formatPercent, formatSignedPercent } from '@/lib/format'
import { trendTone } from '@/lib/insights'
import type { Insights } from '@/lib/types'
import { useLatest } from '@/composables/useLatest'
import { toast } from '@/composables/useToast'
import { dataVersion } from '@/composables/useTransactionEditor'

const month = ref(currentMonth())
const insights = ref<Insights | null>(null)

const applyLatest = useLatest()

async function load() {
  try {
    await applyLatest(api<Insights>('/insights', { query: { month: month.value } }), (data) => {
      insights.value = data
    })
  } catch (error) {
    toast(errorMessage(error), 'error')
  }
}

watch([month, dataVersion], load, { immediate: true })

const tone = computed(() => trendTone(insights.value?.totals.changePct ?? null))
const headline = computed(() => {
  const data = insights.value
  if (!data) return ''
  const pct = data.totals.changePct
  const period = data.isCurrentMonth ? `a esta altura del mes pasado (día ${data.daysElapsed})` : 'el mes anterior'
  if (pct === null) return 'Todavía no hay datos del mes anterior para comparar.'
  if (tone.value === 'flat') return `Venís gastando parecido a ${period}.`
  return `Venís gastando ${formatPercent(Math.abs(pct))} ${pct > 0 ? 'más' : 'menos'} que ${period}.`
})
const maxIncrease = computed(() => Math.max(1, ...(insights.value?.categoryChanges.increases.map((item) => item.delta) ?? [1])))
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">En qué se va la plata</h1>
        <p class="page-description">Comparaciones, gastos que crecen y pagos que se repiten todos los meses.</p>
      </div>
      <MonthPicker v-model="month" />
    </header>

    <div v-if="!insights" class="stats">
      <div v-for="index in 3" :key="index" class="skeleton" style="height: 130px" />
    </div>

    <template v-else>
      <section class="headline" :class="tone">
        <span class="headline-icon">
          <ArrowUpRight v-if="tone === 'up'" :size="20" />
          <ArrowDownRight v-else-if="tone === 'down'" :size="20" />
          <Minus v-else :size="20" />
        </span>
        <p>{{ headline }}</p>
      </section>

      <div class="stats">
        <article class="card stat">
          <p class="stat-label">{{ insights.isCurrentMonth ? `Llevás gastado (al día ${insights.daysElapsed})` : 'Gastaste en el mes' }}</p>
          <p class="stat-value">{{ formatMoney(insights.totals.current) }}</p>
          <p class="stat-foot">
            <span v-if="insights.totals.changePct !== null" class="badge" :class="tone === 'up' ? 'badge-over' : tone === 'down' ? 'badge-ok' : 'badge-neutral'">
              {{ formatSignedPercent(insights.totals.changePct) }}
            </span>
            vs. {{ formatMoney(insights.totals.previousSamePeriod) }} {{ insights.isCurrentMonth ? 'el mes pasado a la misma altura' : 'el mes anterior' }}
          </p>
        </article>
        <article class="card stat">
          <p class="stat-label">{{ insights.isCurrentMonth ? 'Proyección a fin de mes' : 'Mes anterior completo' }}</p>
          <p class="stat-value">
            {{ formatMoney(insights.isCurrentMonth ? insights.totals.projection : insights.totals.previousFull) }}
          </p>
          <p class="stat-foot">
            {{ insights.isCurrentMonth ? `Si seguís a este ritmo. El mes pasado cerró en ${formatMoney(insights.totals.previousFull)}.` : 'Total gastado en el mes anterior.' }}
          </p>
        </article>
        <article class="card stat">
          <p class="stat-label">Promedio de los últimos 3 meses</p>
          <p class="stat-value">{{ formatMoney(insights.totals.averageLast3) }}</p>
          <p class="stat-foot">Para tener una referencia de un mes normal.</p>
        </article>
      </div>

      <div class="two">
        <section class="card">
          <header class="card-header">
            <div>
              <h2 class="card-title">Lo que más subió</h2>
              <p class="card-subtitle">Contra el mismo período del mes anterior</p>
            </div>
          </header>
          <EmptyState v-if="insights.categoryChanges.increases.length === 0" :icon="Sparkles" title="Nada subió" message="Ninguna categoría aumentó respecto del mes anterior." />
          <ul v-else class="rows">
            <li v-for="item in insights.categoryChanges.increases" :key="item.categoryId" class="change">
              <CategoryIcon :icon="item.category?.icon ?? ''" :color="item.category?.color ?? '#94a3b8'" :size="34" />
              <div class="change-body">
                <div class="change-top">
                  <span class="row-name">{{ item.category?.name }}</span>
                  <span class="row-amount up">+{{ formatMoney(item.delta) }}</span>
                </div>
                <div class="bar"><span :style="{ width: `${(item.delta / maxIncrease) * 100}%`, backgroundColor: item.category?.color }" /></div>
                <p class="row-meta">
                  {{ formatMoney(item.previous) }} → {{ formatMoney(item.current) }}
                  <template v-if="item.deltaPct !== null"> · {{ formatSignedPercent(item.deltaPct) }}</template>
                  <template v-else> · nuevo este mes</template>
                </p>
              </div>
            </li>
          </ul>
          <p v-if="insights.categoryChanges.decreases.length" class="decreases">
            Bajaste en
            <template v-for="(item, index) in insights.categoryChanges.decreases" :key="item.categoryId">
              <strong>{{ item.category?.name }}</strong> ({{ formatMoney(Math.abs(item.delta)) }} menos){{ index < insights.categoryChanges.decreases.length - 1 ? ', ' : '.' }}
            </template>
          </p>
        </section>

        <section class="card">
          <header class="card-header">
            <div>
              <h2 class="card-title">Gastos que vienen creciendo</h2>
              <p class="card-subtitle">Subieron tres meses seguidos</p>
            </div>
          </header>
          <EmptyState v-if="insights.growing.length === 0" :icon="TrendingUp" title="Sin tendencias de suba" message="Ninguna categoría creció tres meses seguidos. ¡Bien ahí!" />
          <ul v-else class="rows">
            <li v-for="item in insights.growing" :key="item.categoryId" class="growing">
              <CategoryIcon :icon="item.category?.icon ?? ''" :color="item.category?.color ?? '#94a3b8'" :size="34" />
              <div class="growing-info">
                <span class="row-name">{{ item.category?.name }}</span>
                <span class="row-meta">
                  {{ formatMonthShort(item.months[0]!) }}–{{ formatMonthShort(item.months.at(-1)!) }}:
                  {{ formatMoney(item.totals.at(-1)!) }} en {{ formatMonth(item.months.at(-1)!).toLowerCase() }}
                </span>
              </div>
              <SparkLine :values="item.totals" :color="item.category?.color ?? '#10b981'" />
              <span class="badge badge-over">{{ formatSignedPercent(item.growthPct) }}</span>
            </li>
          </ul>
        </section>
      </div>

      <div class="three">
        <section class="card recurring">
          <header class="card-header">
            <div>
              <h2 class="card-title">Gastos recurrentes</h2>
              <p class="card-subtitle">Pagos que se repiten casi igual todos los meses</p>
            </div>
            <span v-if="insights.recurring.length" class="badge badge-neutral">{{ formatMoney(insights.recurringMonthlyTotal) }}/mes</span>
          </header>
          <EmptyState v-if="insights.recurring.length === 0" :icon="Repeat" title="No detectamos recurrentes" message="Cuando un gasto se repita al menos tres meses, aparece acá." />
          <ul v-else class="rows scroll">
            <li v-for="item in insights.recurring" :key="`${item.categoryId}-${item.note}`" class="recurring-row">
              <CategoryIcon :icon="item.category?.icon ?? ''" :color="item.category?.color ?? '#94a3b8'" :size="34" />
              <div class="growing-info">
                <span class="row-name">{{ item.note }}</span>
                <span class="row-meta">{{ item.category?.name }} · último {{ formatDayMonth(item.lastDate) }} · {{ item.months }} meses</span>
              </div>
              <div class="recurring-amounts">
                <span class="row-amount">{{ formatMoney(item.averageAmount) }}</span>
                <span class="row-meta">{{ formatMoney(item.yearlyCost) }} al año</span>
              </div>
            </li>
          </ul>
        </section>

        <div class="stack">
          <section class="card ant">
            <span class="ant-icon"><Coins :size="20" /></span>
            <div>
              <h2 class="card-title">Gastos chicos</h2>
              <p class="ant-text">
                <strong>{{ insights.smallExpenses.count }}</strong> gastos de hasta {{ formatMoney(insights.smallExpenses.threshold) }} suman
                <strong>{{ formatMoney(insights.smallExpenses.total) }}</strong>
                ({{ formatPercent(insights.smallExpenses.share, 1) }} de lo gastado este mes).
              </p>
            </div>
          </section>

          <section class="card">
            <header class="card-header">
              <div>
                <h2 class="card-title">Los más grandes del mes</h2>
                <p class="card-subtitle">{{ formatMonth(month) }}</p>
              </div>
            </header>
            <ol class="rows top">
              <li v-for="(item, index) in insights.topExpenses" :key="item.id" class="top-row">
                <span class="rank">{{ index + 1 }}</span>
                <div class="growing-info">
                  <span class="row-name">{{ item.note || item.category?.name }}</span>
                  <span class="row-meta">{{ item.category?.name }} · {{ formatDayMonth(item.occurredOn) }}</span>
                </div>
                <span class="row-amount">{{ formatMoney(item.amount) }}</span>
              </li>
              <li v-if="insights.topExpenses.length === 0" class="row-meta">Todavía no hay gastos este mes.</li>
            </ol>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.headline {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
  border-radius: var(--radius);
  font-weight: 650;
  background: var(--surface);
  border: 1px solid var(--border);
}

.headline-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: var(--surface-soft);
  color: var(--text-soft);
}

.headline.up {
  background: var(--peach-a);
  border-color: var(--peach-b);
  color: var(--peach-ink);
}

.headline.up .headline-icon {
  background: var(--peach-b);
  color: var(--peach-ink);
}

.headline.down {
  background: var(--mint-a);
  border-color: var(--mint-b);
  color: var(--mint-ink);
}

.headline.down .headline-icon {
  background: var(--mint-b);
  color: var(--mint-ink);
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.stat {
  display: grid;
  gap: 6px;
  padding: 20px;
}

.stat-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-faint);
}

.stat-value {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.stat-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--text-soft);
}

.two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.three {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.stack {
  display: grid;
  gap: 20px;
}

.rows {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 12px 14px 16px;
  list-style: none;
}

.rows.scroll {
  max-height: 460px;
  overflow-y: auto;
}

.rows > li {
  padding: 10px 8px;
  border-radius: 12px;
}

.rows > li + li {
  border-top: 1px solid var(--border);
  border-radius: 0;
}

.change,
.growing,
.recurring-row,
.top-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.change-body,
.growing-info {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 4px;
}

.change-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.row-name {
  font-weight: 650;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row-amount {
  font-weight: 750;
  font-size: 14px;
  white-space: nowrap;
}

.row-amount.up {
  color: #b4432f;
}

.row-meta {
  font-size: 12px;
  color: var(--text-faint);
}

.bar {
  height: 6px;
  border-radius: 999px;
  background: #edf2f1;
  overflow: hidden;
}

.bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  animation: grow-bar 0.8s var(--ease) both;
  transform-origin: left;
}

.decreases {
  margin: 0 22px 18px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--success-soft);
  color: var(--mint-ink);
  font-size: 13px;
}

.recurring-amounts {
  display: grid;
  justify-items: end;
  gap: 2px;
}

.ant {
  display: flex;
  gap: 14px;
  padding: 20px;
  background: linear-gradient(135deg, var(--cream-a), #fffdf5);
}

.ant-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--cream-b);
  color: var(--cream-ink);
}

.ant-text {
  margin-top: 6px;
  font-size: 14px;
  color: var(--text-soft);
}

.rank {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  font-size: 13px;
  font-weight: 750;
  line-height: 1;
}

@keyframes grow-bar {
  from {
    transform: scaleX(0);
  }
}

@media (max-width: 1100px) {
  .two,
  .three {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 760px) {
  .stats {
    grid-template-columns: minmax(0, 1fr);
  }

  .growing :deep(.spark) {
    display: none;
  }
}
</style>
