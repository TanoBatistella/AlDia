import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from './stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
    title?: string
  }
}

export function createAppRouter() {
  const router = createRouter({
    history: createWebHistory(),
    scrollBehavior: () => ({ top: 0 }),
    routes: [
      {
        path: '/ingresar',
        name: 'login',
        component: () => import('./features/auth/LoginView.vue'),
        meta: { public: true, title: 'Ingresar' },
      },
      {
        path: '/registro',
        name: 'register',
        component: () => import('./features/auth/RegisterView.vue'),
        meta: { public: true, title: 'Crear cuenta' },
      },
      {
        path: '/',
        component: () => import('./components/layout/AppShell.vue'),
        children: [
          {
            path: '',
            name: 'dashboard',
            component: () => import('./features/dashboard/DashboardView.vue'),
            meta: { title: 'Inicio' },
          },
          {
            path: 'movimientos',
            name: 'transactions',
            component: () => import('./features/transactions/TransactionsView.vue'),
            meta: { title: 'Movimientos' },
          },
          {
            path: 'presupuestos',
            name: 'budgets',
            component: () => import('./features/budgets/BudgetsView.vue'),
            meta: { title: 'Presupuestos' },
          },
          {
            path: 'analisis',
            name: 'insights',
            component: () => import('./features/insights/InsightsView.vue'),
            meta: { title: 'En qué se va la plata' },
          },
          {
            path: 'categorias',
            name: 'categories',
            component: () => import('./features/categories/CategoriesView.vue'),
            meta: { title: 'Categorías' },
          },
        ],
      },
      { path: '/:pathMatch(.*)*', redirect: '/' },
    ],
  })

  router.beforeEach(async (to) => {
    const auth = useAuthStore()
    await auth.restore().catch(() => null)
    if (!to.meta.public && !auth.isAuthenticated) {
      return { name: 'login', query: to.fullPath === '/' ? {} : { volver: to.fullPath } }
    }
    if (to.meta.public && auth.isAuthenticated) return { name: 'dashboard' }
    return true
  })

  router.afterEach((to) => {
    document.title = to.meta.title ? `${to.meta.title} · AlDía` : 'AlDía'
  })

  return router
}
