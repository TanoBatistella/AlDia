<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowLeftRight, Lightbulb, LayoutDashboard, LogOut, Plus, Shapes, Target } from 'lucide-vue-next'
import AppLogo from '@/components/AppLogo.vue'
import { useAuthStore } from '@/stores/auth'
import { useCategoriesStore } from '@/stores/categories'
import { confirm } from '@/composables/useConfirm'
import { openNewTransaction } from '@/composables/useTransactionEditor'
import { initials } from '@/lib/greeting'

const emit = defineEmits<{ navigate: [] }>()
const auth = useAuthStore()
const categories = useCategoriesStore()
const router = useRouter()

const links = [
  { to: { name: 'dashboard' }, label: 'Inicio', icon: LayoutDashboard },
  { to: { name: 'transactions' }, label: 'Movimientos', icon: ArrowLeftRight },
  { to: { name: 'budgets' }, label: 'Presupuestos', icon: Target },
  { to: { name: 'insights' }, label: 'En qué se va la plata', icon: Lightbulb },
  { to: { name: 'categories' }, label: 'Categorías', icon: Shapes },
]

function addTransaction() {
  emit('navigate')
  openNewTransaction('expense')
}

async function logout() {
  const accepted = await confirm({
    title: '¿Cerrar sesión?',
    message: 'Vas a tener que ingresar de nuevo para ver tus gastos.',
    confirmLabel: 'Cerrar sesión',
    tone: 'primary',
  })
  if (!accepted) return
  await auth.logout()
  categories.reset()
  emit('navigate')
  await router.replace({ name: 'login' })
}
</script>

<template>
  <div class="sidebar">
    <RouterLink :to="{ name: 'dashboard' }" class="brand" @click="emit('navigate')">
      <AppLogo :size="34" />
    </RouterLink>

    <button type="button" class="btn btn-primary add" @click="addTransaction">
      <Plus :size="18" />
      Nuevo movimiento
    </button>

    <nav class="nav" aria-label="Secciones">
      <RouterLink
        v-for="link in links"
        :key="link.label"
        :to="link.to"
        class="link"
        exact-active-class="active"
        @click="emit('navigate')"
      >
        <component :is="link.icon" :size="19" class="link-icon" />
        <span>{{ link.label }}</span>
      </RouterLink>
    </nav>

    <div v-if="auth.user" class="user">
      <span class="avatar" aria-hidden="true">{{ initials(auth.user.name) }}</span>
      <div class="user-info">
        <span class="user-name">{{ auth.user.name }}</span>
        <span class="user-email">{{ auth.user.email }}</span>
      </div>
      <button type="button" class="icon-btn" aria-label="Cerrar sesión" title="Cerrar sesión" @click="logout">
        <LogOut :size="17" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 22px;
  height: 100%;
  padding: 22px 16px 16px;
}

.brand {
  padding: 0 8px;
}

.add {
  width: 100%;
  height: 44px;
}

.nav {
  display: grid;
  gap: 4px;
  flex: 1;
  align-content: start;
  overflow-y: auto;
}

.link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  height: 44px;
  padding: 0 12px;
  border-radius: 12px;
  color: var(--text-soft);
  font-weight: 600;
  font-size: 14px;
  transition:
    background-color 0.2s var(--ease),
    color 0.2s var(--ease);
}

.link:hover {
  background: var(--surface-soft);
  color: var(--text);
}

.link.active {
  background: var(--success-soft);
  color: var(--teal-800);
}

.link.active::before {
  content: '';
  position: absolute;
  left: -16px;
  top: 10px;
  bottom: 10px;
  width: 4px;
  border-radius: 0 4px 4px 0;
  background: var(--emerald);
}

.link-icon {
  flex-shrink: 0;
}

.user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--surface-soft);
}

.avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--teal-900), var(--teal-700));
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.02em;
}

.user-info {
  display: grid;
  min-width: 0;
  flex: 1;
}

.user-name {
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-email {
  font-size: 12px;
  color: var(--text-faint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
