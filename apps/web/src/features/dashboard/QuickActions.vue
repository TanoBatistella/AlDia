<script setup lang="ts">
import { useRouter } from 'vue-router'
import { Lightbulb, Receipt, Target, Wallet } from 'lucide-vue-next'
import { openNewTransaction } from '@/composables/useTransactionEditor'

const router = useRouter()

const actions = [
  { label: 'Nuevo gasto', icon: Receipt, tone: 'mint', run: () => openNewTransaction('expense') },
  { label: 'Nuevo ingreso', icon: Wallet, tone: 'sky', run: () => openNewTransaction('income') },
  { label: 'Presupuestos', icon: Target, tone: 'cream', run: () => router.push({ name: 'budgets' }) },
  { label: 'En qué se va', icon: Lightbulb, tone: 'peach', run: () => router.push({ name: 'insights' }) },
]
</script>

<template>
  <section class="card quick">
    <h2 class="card-title">Acciones rápidas</h2>
    <div class="grid">
      <button v-for="action in actions" :key="action.label" type="button" class="action" @click="action.run">
        <span class="icon" :class="action.tone"><component :is="action.icon" :size="18" /></span>
        <span class="label">{{ action.label }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.quick {
  display: grid;
  align-content: start;
  gap: 14px;
  padding: 20px;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.action {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--surface-soft);
  text-align: left;
  transition:
    transform 0.25s var(--ease),
    border-color 0.25s var(--ease),
    background-color 0.25s var(--ease),
    box-shadow 0.25s var(--ease);
}

.action:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  background: var(--surface);
  box-shadow: var(--shadow);
}

.icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
}

.icon.mint {
  background: var(--mint-b);
  color: var(--mint-ink);
}

.icon.sky {
  background: var(--sky-b);
  color: var(--sky-ink);
}

.icon.cream {
  background: var(--cream-b);
  color: var(--cream-ink);
}

.icon.peach {
  background: var(--peach-b);
  color: var(--peach-ink);
}

.label {
  font-size: 13px;
  font-weight: 650;
}
</style>
