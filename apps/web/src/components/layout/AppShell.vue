<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Menu, Plus, X } from 'lucide-vue-next'
import AppLogo from '@/components/AppLogo.vue'
import SidebarNav from './SidebarNav.vue'
import TransactionEditor from '@/features/transactions/TransactionEditor.vue'
import { useCategoriesStore } from '@/stores/categories'
import { openNewTransaction } from '@/composables/useTransactionEditor'
import { toast } from '@/composables/useToast'
import { errorMessage } from '@/lib/api'

const menuOpen = ref(false)
const route = useRoute()
const categories = useCategoriesStore()

watch(menuOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

watch(
  () => route.fullPath,
  () => (menuOpen.value = false),
)

onMounted(() => {
  categories.load().catch((error) => toast(errorMessage(error), 'error'))
})
</script>

<template>
  <div class="shell">
    <aside class="desktop-sidebar">
      <SidebarNav />
    </aside>

    <header class="topbar">
      <button type="button" class="icon-btn" aria-label="Abrir menú" :aria-expanded="menuOpen" @click="menuOpen = true">
        <Menu :size="22" />
      </button>
      <RouterLink :to="{ name: 'dashboard' }" aria-label="Ir al inicio">
        <AppLogo :size="30" />
      </RouterLink>
      <button type="button" class="icon-btn add" aria-label="Nuevo gasto" @click="openNewTransaction('expense')">
        <Plus :size="20" />
      </button>
    </header>

    <Transition name="drawer">
      <div v-if="menuOpen" class="drawer-backdrop" @click.self="menuOpen = false">
        <aside class="drawer" aria-label="Menú">
          <button type="button" class="icon-btn close" aria-label="Cerrar menú" @click="menuOpen = false">
            <X :size="20" />
          </button>
          <SidebarNav @navigate="menuOpen = false" />
        </aside>
      </div>
    </Transition>

    <main class="content">
      <RouterView v-slot="{ Component, route: current }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" :key="current.name" />
        </Transition>
      </RouterView>
    </main>

    <TransactionEditor />
  </div>
</template>

<style scoped>
.shell {
  min-height: 100dvh;
}

.desktop-sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  width: var(--sidebar);
  background: var(--surface);
  border-right: 1px solid var(--border);
  z-index: 20;
}

.content {
  margin-left: var(--sidebar);
  padding: 28px 32px 48px;
  max-width: calc(1240px + var(--sidebar));
}

.topbar {
  display: none;
}

.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgb(11 36 39 / 0.45);
  backdrop-filter: blur(2px);
}

.drawer {
  position: absolute;
  inset: 0 auto 0 0;
  width: min(300px, 86vw);
  background: var(--surface);
  box-shadow: var(--shadow-lg);
}

.close {
  position: absolute;
  top: 20px;
  right: 12px;
  z-index: 1;
}

.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.3s var(--ease);
}

.drawer-enter-active .drawer,
.drawer-leave-active .drawer {
  transition: transform 0.35s var(--ease);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .drawer,
.drawer-leave-to .drawer {
  transform: translateX(-100%);
}

@media (max-width: 960px) {
  .desktop-sidebar {
    display: none;
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 60px;
    padding: 0 12px;
    background: rgb(255 255 255 / 0.88);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--border);
  }

  .topbar .icon-btn {
    color: var(--text);
  }

  .topbar .add {
    background: var(--teal-800);
    color: #fff;
  }

  .content {
    margin-left: 0;
    padding: 20px 16px 40px;
  }
}
</style>
