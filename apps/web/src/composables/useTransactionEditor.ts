import { reactive, ref } from 'vue'
import type { Kind, Transaction } from '@/lib/types'

export const editorState = reactive<{ open: boolean; kind: Kind; transaction: Transaction | null }>({
  open: false,
  kind: 'expense',
  transaction: null,
})

export const dataVersion = ref(0)

export function openNewTransaction(kind: Kind = 'expense') {
  Object.assign(editorState, { open: true, kind, transaction: null })
}

export function openEditTransaction(transaction: Transaction) {
  Object.assign(editorState, { open: true, kind: transaction.kind, transaction })
}

export function closeTransactionEditor() {
  editorState.open = false
}

export function notifyDataChanged() {
  dataVersion.value++
}
