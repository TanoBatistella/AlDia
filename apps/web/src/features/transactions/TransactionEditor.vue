<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { TriangleAlert } from 'lucide-vue-next'
import BaseModal from '@/components/ui/BaseModal.vue'
import { api, errorMessage } from '@/lib/api'
import { amountToInput, parseAmount } from '@/lib/format'
import { todayIso } from '@/lib/dates'
import type { Kind, Transaction, TransactionInput } from '@/lib/types'
import { useCategoriesStore } from '@/stores/categories'
import { closeTransactionEditor, editorState, notifyDataChanged } from '@/composables/useTransactionEditor'
import { toast } from '@/composables/useToast'

const categories = useCategoriesStore()
const form = reactive({ kind: 'expense' as Kind, categoryId: '', amount: '', occurredOn: todayIso(), note: '' })
const error = ref('')
const saving = ref(false)
const isEditing = computed(() => editorState.transaction !== null)
const options = computed(() => categories.ofKind(form.kind))
const title = computed(() => {
  if (isEditing.value) return 'Editar movimiento'
  return form.kind === 'expense' ? 'Nuevo gasto' : 'Nuevo ingreso'
})

watch(
  () => editorState.open,
  async (open) => {
    if (!open) return
    error.value = ''
    await categories.load().catch(() => undefined)
    const current = editorState.transaction
    Object.assign(form, {
      kind: current?.kind ?? editorState.kind,
      categoryId: current?.category.id ?? '',
      amount: current ? amountToInput(current.amount) : '',
      occurredOn: current?.occurredOn ?? todayIso(),
      note: current?.note ?? '',
    })
    if (!form.categoryId) form.categoryId = options.value[0]?.id ?? ''
  },
)

function setKind(kind: Kind) {
  if (form.kind === kind) return
  form.kind = kind
  form.categoryId = options.value[0]?.id ?? ''
}

async function save() {
  error.value = ''
  const amount = parseAmount(form.amount)
  if (amount === null) {
    error.value = 'Ingresá un monto mayor a cero, por ejemplo 12.500 o 12.500,50.'
    return
  }
  if (!form.categoryId) {
    error.value = 'Elegí una categoría.'
    return
  }
  const payload: TransactionInput = {
    kind: form.kind,
    categoryId: form.categoryId,
    amount,
    occurredOn: form.occurredOn,
    note: form.note.trim(),
  }
  saving.value = true
  try {
    if (editorState.transaction) {
      await api<Transaction>(`/transactions/${editorState.transaction.id}`, { method: 'PATCH', body: payload })
      toast('Movimiento actualizado')
    } else {
      await api<Transaction>('/transactions', { method: 'POST', body: payload })
      toast(form.kind === 'expense' ? 'Gasto registrado' : 'Ingreso registrado')
    }
    void categories.load(true)
    notifyDataChanged()
    closeTransactionEditor()
  } catch (caught) {
    error.value = errorMessage(caught)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :open="editorState.open" :title="title" :width="460" @close="closeTransactionEditor">
    <form id="transaction-form" class="form" novalidate @submit.prevent="save">
      <div class="segmented kind" role="group" aria-label="Tipo de movimiento">
        <button type="button" :aria-pressed="form.kind === 'expense'" @click="setKind('expense')">Gasto</button>
        <button type="button" :aria-pressed="form.kind === 'income'" @click="setKind('income')">Ingreso</button>
      </div>

      <label class="field">
        <span class="field-label">Monto</span>
        <div class="amount">
          <span class="currency">$</span>
          <input
            v-model="form.amount"
            class="input amount-input"
            inputmode="decimal"
            autocomplete="off"
            placeholder="0"
            autofocus
            :aria-invalid="Boolean(error) && !parseAmount(form.amount)"
          />
        </div>
      </label>

      <div class="row">
        <label class="field">
          <span class="field-label">Categoría</span>
          <select v-model="form.categoryId" class="input">
            <option v-for="category in options" :key="category.id" :value="category.id">{{ category.name }}</option>
          </select>
        </label>
        <label class="field">
          <span class="field-label">Fecha</span>
          <input v-model="form.occurredOn" type="date" class="input" required />
        </label>
      </div>

      <label class="field">
        <span class="field-label">Nota <span class="optional">(opcional)</span></span>
        <input v-model="form.note" class="input" maxlength="140" placeholder="Ej.: Compra en el súper" />
      </label>

      <Transition name="fade">
        <p v-if="error" class="form-error" role="alert"><TriangleAlert :size="16" />{{ error }}</p>
      </Transition>
    </form>

    <template #footer>
      <button type="button" class="btn btn-secondary" @click="closeTransactionEditor">Cancelar</button>
      <button type="submit" form="transaction-form" class="btn btn-primary" :disabled="saving">
        {{ saving ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Guardar' }}
      </button>
    </template>
  </BaseModal>
</template>

<style scoped>
.form {
  display: grid;
  gap: 16px;
}

.kind {
  width: 100%;
}

.kind button {
  flex: 1;
}

.amount {
  position: relative;
}

.currency {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 22px;
  font-weight: 700;
  color: var(--text-faint);
}

.amount-input {
  height: 58px;
  padding-left: 38px;
  font-size: 26px;
  font-weight: 750;
  letter-spacing: -0.02em;
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.optional {
  font-weight: 500;
  color: var(--text-faint);
}

@media (max-width: 420px) {
  .row {
    grid-template-columns: 1fr;
  }
}
</style>
