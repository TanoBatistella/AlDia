<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, EyeOff, TriangleAlert } from 'lucide-vue-next'
import AuthLayout from './AuthLayout.vue'
import { errorMessage } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const form = reactive({ email: '', password: '' })
const error = ref('')
const loading = ref(false)
const showPassword = ref(false)

async function submit() {
  error.value = ''
  if (!form.email.trim() || !form.password) {
    error.value = 'Completá tu email y tu contraseña.'
    return
  }
  loading.value = true
  try {
    await auth.login(form.email.trim(), form.password)
    const target = typeof route.query.volver === 'string' && route.query.volver.startsWith('/') ? route.query.volver : '/'
    await router.replace(target)
  } catch (caught) {
    error.value = errorMessage(caught)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout title="Ingresá a tu cuenta" subtitle="Qué bueno verte de nuevo. Tus números te esperan.">
    <form class="form" novalidate @submit.prevent="submit">
      <label class="field">
        <span class="field-label">Email</span>
        <input v-model="form.email" class="input" type="email" autocomplete="email" placeholder="vos@ejemplo.com" autofocus />
      </label>
      <label class="field">
        <span class="field-label">Contraseña</span>
        <span class="password">
          <input
            v-model="form.password"
            class="input"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="Tu contraseña"
          />
          <button
            type="button"
            class="icon-btn toggle"
            :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
            @click="showPassword = !showPassword"
          >
            <EyeOff v-if="showPassword" :size="18" />
            <Eye v-else :size="18" />
          </button>
        </span>
      </label>
      <Transition name="fade">
        <p v-if="error" class="form-error" role="alert"><TriangleAlert :size="16" />{{ error }}</p>
      </Transition>
      <button type="submit" class="btn btn-primary submit" :disabled="loading">
        {{ loading ? 'Ingresando…' : 'Ingresar' }}
      </button>
      <p class="switch">¿No tenés cuenta? <RouterLink :to="{ name: 'register' }">Creala gratis</RouterLink></p>
    </form>
  </AuthLayout>
</template>

<style scoped>
.form {
  display: grid;
  gap: 16px;
}

.password {
  position: relative;
  display: block;
}

.password .input {
  padding-right: 48px;
}

.toggle {
  position: absolute;
  right: 4px;
  top: 4px;
}

.submit {
  height: 46px;
  margin-top: 4px;
}

.switch {
  text-align: center;
  font-size: 14px;
  color: var(--text-soft);
}

.switch a {
  color: var(--emerald-strong);
  font-weight: 700;
}
</style>
