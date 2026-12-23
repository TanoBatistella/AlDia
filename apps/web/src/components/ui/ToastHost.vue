<script setup lang="ts">
import { CircleCheck, TriangleAlert, X } from 'lucide-vue-next'
import { dismissToast, toasts } from '@/composables/useToast'
</script>

<template>
  <Teleport to="body">
    <div class="toasts" aria-live="polite">
      <TransitionGroup name="toast">
        <div v-for="item in toasts" :key="item.id" class="toast" :class="item.tone" role="status">
          <CircleCheck v-if="item.tone === 'success'" :size="18" class="icon" />
          <TriangleAlert v-else :size="18" class="icon" />
          <span>{{ item.message }}</span>
          <button type="button" class="close" aria-label="Cerrar aviso" @click="dismissToast(item.id)">
            <X :size="14" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toasts {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 80;
  display: grid;
  gap: 10px;
  justify-items: end;
  pointer-events: none;
}

.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(380px, calc(100vw - 40px));
  padding: 12px 12px 12px 14px;
  border-radius: 14px;
  background: var(--teal-950);
  color: #fff;
  font-size: 14px;
  font-weight: 550;
  box-shadow: var(--shadow-lg);
}

.icon {
  flex-shrink: 0;
  color: #6ee7b7;
}

.toast.error .icon {
  color: #fca5a5;
}

.close {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  margin-left: 4px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgb(255 255 255 / 0.6);
}

.close:hover {
  background: rgb(255 255 255 / 0.1);
  color: #fff;
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.3s var(--ease),
    transform 0.3s var(--ease);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.98);
}

.toast-move {
  transition: transform 0.3s var(--ease);
}

@media (max-width: 640px) {
  .toasts {
    left: 16px;
    right: 16px;
    bottom: 16px;
    justify-items: stretch;
  }

  .toast {
    max-width: none;
  }
}
</style>
