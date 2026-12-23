import '@fontsource-variable/plus-jakarta-sans'
import './styles/main.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { createAppRouter } from './router'
import { onUnauthorized } from './lib/api'
import { useAuthStore } from './stores/auth'
import { useCategoriesStore } from './stores/categories'

const app = createApp(App)
const pinia = createPinia()
const router = createAppRouter()

app.use(pinia)
app.use(router)

onUnauthorized(() => {
  useAuthStore().clear()
  useCategoriesStore().reset()
  if (!router.currentRoute.value.meta.public) {
    void router.replace({ name: 'login', query: { volver: router.currentRoute.value.fullPath } })
  }
})

app.mount('#app')
