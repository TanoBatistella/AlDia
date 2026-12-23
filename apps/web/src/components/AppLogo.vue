<script setup lang="ts">
import { useId } from 'vue'

const gradientId = `aldia-logo-${useId()}`

withDefaults(defineProps<{ size?: number; inverted?: boolean; showName?: boolean }>(), {
  size: 36,
  inverted: false,
  showName: true,
})
</script>

<template>
  <span class="logo" :class="{ inverted }">
    <svg :width="size" :height="size" viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient :id="gradientId" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#0f2f33" />
          <stop offset="1" stop-color="#134e4a" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" :fill="inverted ? '#ffffff' : `url(#${gradientId})`" />
      <path
        d="M13 25.5l6.5 6.5L35 16.5"
        fill="none"
        :stroke="inverted ? '#10b981' : '#34d399'"
        stroke-width="4.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <circle cx="35" cy="16.5" r="3.2" :fill="inverted ? '#f59e0b' : '#fef3c7'" />
    </svg>
    <span v-if="showName" class="name">Al<strong>Día</strong></span>
  </span>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

svg {
  flex-shrink: 0;
  display: block;
}

.name {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.03em;
  color: var(--teal-900);
}

.name strong {
  font-weight: 800;
  color: var(--emerald-strong);
}

.inverted .name {
  color: #fff;
}

.inverted .name strong {
  color: #6ee7b7;
}
</style>
