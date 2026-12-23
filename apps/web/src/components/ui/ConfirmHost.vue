<script setup lang="ts">
import { confirmState, settleConfirm } from '@/composables/useConfirm'
import BaseModal from './BaseModal.vue'
</script>

<template>
  <BaseModal :open="confirmState.open" :title="confirmState.title" :width="420" @close="settleConfirm(false)">
    <p class="message">{{ confirmState.message }}</p>
    <template #footer>
      <button type="button" class="btn btn-secondary" @click="settleConfirm(false)">
        {{ confirmState.cancelLabel }}
      </button>
      <button
        type="button"
        class="btn"
        :class="confirmState.tone === 'danger' ? 'btn-danger' : 'btn-primary'"
        @click="settleConfirm(true)"
      >
        {{ confirmState.confirmLabel }}
      </button>
    </template>
  </BaseModal>
</template>

<style scoped>
.message {
  color: var(--text-soft);
}
</style>
