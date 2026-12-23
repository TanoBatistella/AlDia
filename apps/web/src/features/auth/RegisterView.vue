<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { TriangleAlert } from 'lucide-vue-next'
import AuthLayout from './AuthLayout.vue'
import { errorMessage } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const form = reactive({ name: '', email: '', password: '' })
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  if (form.name.trim().length < 2) {
    error.value = 'Ingresá tu nombre.'
    return
  }
  if (form.password.length < 8) {
    error.value = 'La contraseña tiene que tener al menos 8 caracteres.'
    return
  }
  loading.value = true
  try {
    await auth.register(form.name.trim(), form.email.trim(), form.password)
    await router.replace({ name: 'dashboard' })
  } catch (caught) {
    error.value = errorMessage(caught)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout title="Creá tu cuenta" subtitle="En un minuto empezás a ordenar tus gastos. Te armamos categorías para arrancar.">
    <form class="form" novalidate @submit.prevent="submit">
      <label class="field">
        <span class="field-label">Nombre y apellido</span>
        <input v-model="form.name" class="input" autocomplete="name" placeholder="Ej.: Ana Gómez" maxlength="60" autofocus />
      </label>
      <label class="field">
        <span class="field-label">Email</span>
        <input v-model="form.email" class="input" type="email" autocomplete="email" placeholder="vos@ejemplo.com" />
      </label>
      <label class="field">
        <span class="field-label">Contraseña</span>
        <input v-model="form.password" class="input" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" />
      </label>
      <Transition name="fade">
        <p v-if="error" class="form-error" role="alert"><TriangleAlert :size="16" />{{ error }}</p>
      </Transition>
      <button type="submit" class="btn btn-primary submit" :disabled="loading">
        {{ loading ? 'Creando cuenta…' : 'Crear cuenta' }}
      </button>
      <p class="switch">¿Ya tenés cuenta? <RouterLink :to="{ name: 'login' }">Ingresá</RouterLink></p>
    </form>
  </AuthLayout>
</template>

<style scoped>
.form {
  display: grid;
  gap: 16px;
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
