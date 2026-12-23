<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ icon: Component; title: string; message?: string }>()
</script>

<template>
  <div class="empty">
    <span class="icon"><component :is="icon" :size="22" /></span>
    <p class="title">{{ title }}</p>
    <p v-if="message" class="message">{{ message }}</p>
    <slot />
  </div>
</template>

<style scoped>
.empty {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 36px 20px;
  text-align: center;
}

.icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  margin-bottom: 6px;
  border-radius: 16px;
  background: var(--success-soft);
  color: var(--emerald-strong);
}

.title {
  font-weight: 700;
}

.message {
  max-width: 340px;
  font-size: 14px;
  color: var(--text-soft);
}
</style>
