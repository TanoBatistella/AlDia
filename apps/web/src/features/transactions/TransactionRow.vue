<script setup lang="ts">
import { Pencil, Trash2 } from 'lucide-vue-next'
import CategoryIcon from '@/components/ui/CategoryIcon.vue'
import { formatDate, formatMoney } from '@/lib/format'
import type { Transaction } from '@/lib/types'

withDefaults(defineProps<{ transaction: Transaction; actions?: boolean }>(), { actions: false })
const emit = defineEmits<{ edit: [Transaction]; remove: [Transaction] }>()
</script>

<template>
  <div class="row">
    <CategoryIcon :icon="transaction.category.icon" :color="transaction.category.color" />
    <div class="info">
      <p class="title">{{ transaction.note || transaction.category.name }}</p>
      <p class="meta">
        <span>{{ transaction.category.name }}</span>
        <span aria-hidden="true">·</span>
        <span>{{ formatDate(transaction.occurredOn) }}</span>
      </p>
    </div>
    <p class="amount" :class="transaction.kind === 'income' ? 'amount-income' : 'amount-expense'">
      {{ transaction.kind === 'income' ? '+' : '−' }}{{ formatMoney(transaction.amount) }}
    </p>
    <div v-if="actions" class="actions">
      <button type="button" class="icon-btn" aria-label="Editar movimiento" @click="emit('edit', transaction)">
        <Pencil :size="16" />
      </button>
      <button type="button" class="icon-btn danger" aria-label="Borrar movimiento" @click="emit('remove', transaction)">
        <Trash2 :size="16" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.info {
  flex: 1;
  min-width: 0;
}

.title {
  font-weight: 650;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta {
  display: flex;
  gap: 6px;
  font-size: 12px;
  color: var(--text-faint);
  white-space: nowrap;
  overflow: hidden;
}

.amount {
  font-weight: 750;
  font-size: 14px;
  white-space: nowrap;
}

.actions {
  display: flex;
  gap: 2px;
}
</style>
