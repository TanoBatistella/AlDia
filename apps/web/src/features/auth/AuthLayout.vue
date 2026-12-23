<script setup lang="ts">
import { ChartPie, Repeat, Target } from 'lucide-vue-next'
import AppLogo from '@/components/AppLogo.vue'

defineProps<{ title: string; subtitle: string }>()

const highlights = [
  { icon: Target, text: 'Presupuestos por categoría con avisos antes de pasarte' },
  { icon: ChartPie, text: 'Gráficos claros de en qué gastás cada mes' },
  { icon: Repeat, text: 'Detecta gastos recurrentes y los que vienen creciendo' },
]
</script>

<template>
  <div class="auth">
    <aside class="brand">
      <AppLogo inverted :size="40" />
      <div class="pitch">
        <h1>Tus gastos, al día.</h1>
        <p>Registrá ingresos y gastos en segundos y entendé, de un vistazo, adónde se va tu plata.</p>
        <ul>
          <li v-for="item in highlights" :key="item.text">
            <span class="bullet"><component :is="item.icon" :size="16" /></span>
            {{ item.text }}
          </li>
        </ul>
      </div>
      <p class="foot">Hecho en Argentina · montos en pesos</p>
    </aside>

    <main class="panel">
      <div class="form-wrap">
        <AppLogo class="mobile-logo" :size="36" />
        <h2 class="title">{{ title }}</h2>
        <p class="subtitle">{{ subtitle }}</p>
        <slot />
      </div>
    </main>
  </div>
</template>

<style scoped>
.auth {
  display: grid;
  grid-template-columns: minmax(380px, 1fr) minmax(0, 1.1fr);
  min-height: 100dvh;
  background: var(--surface);
}

.brand {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 32px;
  padding: 40px 48px;
  color: #fff;
  background:
    radial-gradient(circle at 10% 110%, rgb(16 185 129 / 0.35), transparent 50%),
    radial-gradient(circle at 100% 0%, rgb(6 182 212 / 0.18), transparent 45%),
    linear-gradient(150deg, #0f2f33 0%, #134e4a 100%);
  overflow: hidden;
}

.pitch {
  display: grid;
  gap: 16px;
  max-width: 440px;
  animation: page-in 0.6s var(--ease) both;
}

.pitch h1 {
  font-size: 40px;
  font-weight: 800;
}

.pitch p {
  color: rgb(255 255 255 / 0.78);
  font-size: 16px;
}

.pitch ul {
  display: grid;
  gap: 12px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.pitch li {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  font-weight: 550;
}

.bullet {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgb(255 255 255 / 0.1);
  color: #6ee7b7;
}

.foot {
  font-size: 13px;
  color: rgb(255 255 255 / 0.55);
}

.panel {
  display: grid;
  place-items: center;
  padding: 40px 24px;
}

.form-wrap {
  width: 100%;
  max-width: 400px;
  animation: page-in 0.5s var(--ease) both;
}

.mobile-logo {
  display: none;
  margin-bottom: 24px;
}

.title {
  font-size: 28px;
  font-weight: 800;
}

.subtitle {
  margin: 6px 0 28px;
  color: var(--text-soft);
}

@media (max-width: 900px) {
  .auth {
    grid-template-columns: minmax(0, 1fr);
  }

  .brand {
    display: none;
  }

  .panel {
    place-items: start center;
    padding-top: 48px;
  }

  .mobile-logo {
    display: inline-flex;
  }
}
</style>
