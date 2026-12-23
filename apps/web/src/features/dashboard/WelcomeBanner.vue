<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from 'lucide-vue-next'
import { alertsMessage, firstName, greetingFor } from '@/lib/greeting'
import { openNewTransaction } from '@/composables/useTransactionEditor'

const props = defineProps<{ name: string; alerts: number | null }>()
const greeting = computed(() => `${greetingFor(new Date().getHours())}, ${firstName(props.name)}!`)
</script>

<template>
  <section class="banner">
    <div class="text">
      <h1 class="greeting">¡{{ greeting }}</h1>
      <Transition name="fade" mode="out-in">
        <p :key="alerts ?? -1" class="subtitle">
          {{ alerts === null ? 'Estamos preparando tu resumen…' : alertsMessage(alerts) }}
        </p>
      </Transition>
      <button type="button" class="add" @click="openNewTransaction('expense')">
        <Plus :size="16" :stroke-width="2.5" />
        Agregar gasto
      </button>
    </div>

    <svg class="art" viewBox="0 0 200 160" aria-hidden="true">
      <circle cx="150" cy="150" r="90" fill="rgb(255 255 255 / 0.04)" />
      <circle cx="40" cy="20" r="46" fill="rgb(255 255 255 / 0.035)" />
      <g class="coins">
        <ellipse cx="96" cy="128" rx="38" ry="11" fill="#0b2427" opacity="0.35" />
        <rect x="62" y="104" width="68" height="18" rx="9" fill="#d97706" />
        <ellipse cx="96" cy="104" rx="34" ry="9" fill="#fbbf24" />
        <rect x="66" y="86" width="60" height="18" rx="9" fill="#059669" />
        <ellipse cx="96" cy="86" rx="30" ry="8" fill="#34d399" />
        <rect x="70" y="68" width="52" height="18" rx="9" fill="#0891b2" />
        <ellipse cx="96" cy="68" rx="26" ry="7" fill="#67e8f9" />
      </g>
      <g class="sprout">
        <path d="M96 66 C96 54 96 46 96 38" stroke="#6ee7b7" stroke-width="3.5" stroke-linecap="round" fill="none" />
        <path d="M96 50 C82 50 74 40 74 30 C88 30 96 38 96 50 Z" fill="#10b981" />
        <path d="M96 42 C110 42 120 32 120 20 C104 20 96 30 96 42 Z" fill="#34d399" />
      </g>
      <g class="check">
        <circle cx="152" cy="52" r="17" fill="#fef3c7" />
        <path d="M144 52.5l5.5 5.5 10-11" stroke="#134e4a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      </g>
    </svg>
  </section>
</template>

<style scoped>
.banner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 200px;
  padding: 30px 32px;
  border-radius: var(--radius-lg);
  background:
    radial-gradient(circle at 85% 110%, rgb(16 185 129 / 0.25), transparent 55%),
    linear-gradient(120deg, #0f2f33 0%, #134e4a 100%);
  color: #fff;
  overflow: hidden;
  box-shadow: var(--shadow);
}

.text {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 8px;
  justify-items: start;
}

.greeting {
  font-size: 28px;
  font-weight: 800;
}

.subtitle {
  font-size: 15px;
  color: rgb(255 255 255 / 0.78);
}

.add {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  margin-top: 14px;
  padding: 0 16px;
  border: 0;
  border-radius: 11px;
  background: #fff;
  color: var(--teal-900);
  font-weight: 700;
  font-size: 14px;
  box-shadow: 0 8px 20px -10px rgb(0 0 0 / 0.5);
  transition:
    transform 0.25s var(--ease),
    box-shadow 0.25s var(--ease);
}

.add:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 24px -10px rgb(0 0 0 / 0.55);
}

.art {
  width: 200px;
  flex-shrink: 0;
  margin: -10px -6px -30px 0;
}

.sprout {
  transform-origin: 96px 66px;
  animation: grow 0.9s var(--ease) 0.15s both;
}

.check {
  transform-origin: 152px 52px;
  animation: pop 0.6s var(--ease) 0.6s both;
}

.coins {
  animation: rise 0.7s var(--ease) both;
}

@keyframes grow {
  from {
    transform: scale(0.2);
    opacity: 0;
  }
}

@keyframes pop {
  from {
    transform: scale(0.4);
    opacity: 0;
  }
}

@keyframes rise {
  from {
    transform: translateY(12px);
    opacity: 0;
  }
}

@media (max-width: 640px) {
  .banner {
    min-height: 0;
    padding: 24px 20px;
  }

  .greeting {
    font-size: 23px;
  }

  .art {
    position: absolute;
    right: -30px;
    bottom: -20px;
    width: 150px;
    opacity: 0.55;
  }
}
</style>
