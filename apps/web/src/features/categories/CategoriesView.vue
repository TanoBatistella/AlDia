<script setup lang="ts">
import { computed, reactive } from 'vue'
import { Pencil, Plus, Trash2, TriangleAlert } from 'lucide-vue-next'
import BaseModal from '@/components/ui/BaseModal.vue'
import CategoryIcon from '@/components/ui/CategoryIcon.vue'
import { errorMessage } from '@/lib/api'
import { CATEGORY_COLORS, CATEGORY_ICONS, ICON_LABELS } from '@/lib/icons'
import type { Category, Kind } from '@/lib/types'
import { useCategoriesStore } from '@/stores/categories'
import { confirm } from '@/composables/useConfirm'
import { toast } from '@/composables/useToast'
import { notifyDataChanged } from '@/composables/useTransactionEditor'

const store = useCategoriesStore()
const iconNames = Object.keys(CATEGORY_ICONS)

const groups = computed(() => [
  { kind: 'expense' as Kind, title: 'Gastos', items: store.expenses },
  { kind: 'income' as Kind, title: 'Ingresos', items: store.incomes },
])

const editor = reactive({
  open: false,
  category: null as Category | null,
  kind: 'expense' as Kind,
  name: '',
  color: CATEGORY_COLORS[0]!,
  icon: 'shopping-cart',
  error: '',
  saving: false,
})

const removal = reactive({ open: false, category: null as Category | null, moveTo: '', error: '', saving: false })
const moveOptions = computed(() =>
  removal.category ? store.ofKind(removal.category.kind).filter((item) => item.id !== removal.category!.id) : [],
)

function openCreate(kind: Kind) {
  Object.assign(editor, {
    open: true,
    category: null,
    kind,
    name: '',
    color: CATEGORY_COLORS[store.ofKind(kind).length % CATEGORY_COLORS.length],
    icon: kind === 'expense' ? 'receipt' : 'wallet',
    error: '',
  })
}

function openEdit(category: Category) {
  Object.assign(editor, {
    open: true,
    category,
    kind: category.kind,
    name: category.name,
    color: category.color,
    icon: category.icon,
    error: '',
  })
}

async function save() {
  if (!editor.name.trim()) {
    editor.error = 'Poné un nombre para la categoría.'
    return
  }
  editor.saving = true
  try {
    const draft = { name: editor.name.trim(), color: editor.color, icon: editor.icon }
    if (editor.category) {
      await store.update(editor.category.id, draft)
      toast('Categoría actualizada')
      notifyDataChanged()
    } else {
      await store.create({ ...draft, kind: editor.kind })
      toast('Categoría creada')
    }
    editor.open = false
  } catch (error) {
    editor.error = errorMessage(error)
  } finally {
    editor.saving = false
  }
}

async function askRemove(category: Category) {
  if (category.transactionCount === 0) {
    const accepted = await confirm({
      title: `¿Borrar ${category.name}?`,
      message: 'La categoría no tiene movimientos. Si tenía presupuesto, también se quita.',
      confirmLabel: 'Borrar',
    })
    if (accepted) await remove(category)
    return
  }
  Object.assign(removal, { open: true, category, moveTo: '', error: '' })
  removal.moveTo = moveOptions.value[0]?.id ?? ''
}

async function remove(category: Category, moveTo?: string) {
  removal.saving = true
  try {
    await store.remove(category.id, moveTo)
    toast(`Categoría ${category.name} borrada`)
    removal.open = false
    notifyDataChanged()
  } catch (error) {
    if (removal.open) removal.error = errorMessage(error)
    else toast(errorMessage(error), 'error')
  } finally {
    removal.saving = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">Categorías</h1>
        <p class="page-description">Ordená tus movimientos a tu manera: cambiá nombres, colores e íconos.</p>
      </div>
    </header>

    <div class="columns">
      <section v-for="group in groups" :key="group.kind" class="card">
        <header class="card-header">
          <div>
            <h2 class="card-title">{{ group.title }}</h2>
            <p class="card-subtitle">{{ group.items.length }} categorías</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" @click="openCreate(group.kind)">
            <Plus :size="15" /> Nueva
          </button>
        </header>
        <div v-if="!store.loaded" class="body">
          <div v-for="index in 5" :key="index" class="skeleton" style="height: 52px; margin-bottom: 8px" />
        </div>
        <TransitionGroup v-else tag="ul" name="list" class="body list">
          <li v-for="category in group.items" :key="category.id" class="item">
            <CategoryIcon :icon="category.icon" :color="category.color" />
            <div class="info">
              <p class="name">{{ category.name }}</p>
              <p class="count">
                {{ category.transactionCount === 1 ? '1 movimiento' : `${category.transactionCount} movimientos` }}
              </p>
            </div>
            <button type="button" class="icon-btn" :aria-label="`Editar ${category.name}`" @click="openEdit(category)">
              <Pencil :size="16" />
            </button>
            <button type="button" class="icon-btn danger" :aria-label="`Borrar ${category.name}`" @click="askRemove(category)">
              <Trash2 :size="16" />
            </button>
          </li>
        </TransitionGroup>
      </section>
    </div>

    <BaseModal
      :open="editor.open"
      :title="editor.category ? 'Editar categoría' : editor.kind === 'expense' ? 'Nueva categoría de gastos' : 'Nueva categoría de ingresos'"
      :width="480"
      @close="editor.open = false"
    >
      <form id="category-form" class="form" novalidate @submit.prevent="save">
        <div class="preview">
          <CategoryIcon :icon="editor.icon" :color="editor.color" :size="48" />
          <label class="field grow">
            <span class="field-label">Nombre</span>
            <input v-model="editor.name" class="input" maxlength="40" placeholder="Ej.: Gimnasio" autofocus />
          </label>
        </div>

        <fieldset class="field picker">
          <legend class="field-label">Color</legend>
          <div class="swatches">
            <button
              v-for="color in CATEGORY_COLORS"
              :key="color"
              type="button"
              class="swatch"
              :class="{ selected: editor.color === color }"
              :style="{ backgroundColor: color }"
              :aria-label="`Color ${color}`"
              :aria-pressed="editor.color === color"
              @click="editor.color = color"
            />
          </div>
        </fieldset>

        <fieldset class="field picker">
          <legend class="field-label">Ícono</legend>
          <div class="icons">
            <button
              v-for="icon in iconNames"
              :key="icon"
              type="button"
              class="icon-option"
              :class="{ selected: editor.icon === icon }"
              :aria-label="`Ícono ${ICON_LABELS[icon] ?? icon}`"
              :aria-pressed="editor.icon === icon"
              :style="editor.icon === icon ? { color: editor.color, borderColor: editor.color } : {}"
              @click="editor.icon = icon"
            >
              <component :is="CATEGORY_ICONS[icon]" :size="18" />
            </button>
          </div>
        </fieldset>

        <Transition name="fade">
          <p v-if="editor.error" class="form-error" role="alert"><TriangleAlert :size="16" />{{ editor.error }}</p>
        </Transition>
      </form>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="editor.open = false">Cancelar</button>
        <button type="submit" form="category-form" class="btn btn-primary" :disabled="editor.saving">
          {{ editor.saving ? 'Guardando…' : 'Guardar' }}
        </button>
      </template>
    </BaseModal>

    <BaseModal
      :open="removal.open"
      :title="`¿Borrar ${removal.category?.name ?? ''}?`"
      :width="440"
      @close="removal.open = false"
    >
      <div class="form">
        <p class="removal-text">
          Esta categoría tiene
          <strong>{{ removal.category?.transactionCount }} movimientos</strong>. Elegí a qué categoría pasarlos antes de borrarla.
        </p>
        <label class="field">
          <span class="field-label">Pasar los movimientos a</span>
          <select v-model="removal.moveTo" class="input">
            <option v-for="option in moveOptions" :key="option.id" :value="option.id">{{ option.name }}</option>
          </select>
        </label>
        <Transition name="fade">
          <p v-if="removal.error" class="form-error" role="alert"><TriangleAlert :size="16" />{{ removal.error }}</p>
        </Transition>
      </div>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="removal.open = false">Cancelar</button>
        <button
          type="button"
          class="btn btn-danger"
          :disabled="removal.saving || !removal.moveTo"
          @click="remove(removal.category!, removal.moveTo)"
        >
          Mover y borrar
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  align-items: start;
}

.body {
  padding: 12px 12px 14px;
}

.list {
  position: relative;
  margin: 0;
  list-style: none;
}

.item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  border-radius: 12px;
  transition: background-color 0.2s var(--ease);
}

.item:hover {
  background: var(--surface-soft);
}

.info {
  flex: 1;
  min-width: 0;
}

.name {
  font-weight: 650;
  font-size: 14px;
}

.count {
  font-size: 12px;
  color: var(--text-faint);
}

.form {
  display: grid;
  gap: 18px;
}

.preview {
  display: flex;
  align-items: flex-end;
  gap: 14px;
}

.grow {
  flex: 1;
}

.picker {
  margin: 0;
  padding: 0;
  border: 0;
}

.picker legend {
  margin-bottom: 8px;
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.swatch {
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  box-shadow: inset 0 0 0 2px rgb(255 255 255 / 0.4);
  transition: transform 0.2s var(--ease), box-shadow 0.2s var(--ease);
}

.swatch:hover {
  transform: scale(1.08);
}

.swatch.selected {
  box-shadow:
    0 0 0 3px #fff,
    0 0 0 5px var(--text);
}

.icons {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(42px, 1fr));
  gap: 8px;
}

.icon-option {
  display: grid;
  place-items: center;
  height: 42px;
  padding: 0;
  border-radius: 11px;
  border: 1.5px solid var(--border);
  background: var(--surface);
  color: var(--text-soft);
  transition:
    border-color 0.2s var(--ease),
    color 0.2s var(--ease),
    background-color 0.2s var(--ease);
}

.icon-option:hover {
  background: var(--surface-soft);
  color: var(--text);
}

.icon-option.selected {
  background: var(--surface-soft);
}

.icon-option :deep(svg) {
  display: block;
}

.removal-text {
  color: var(--text-soft);
}

@media (max-width: 900px) {
  .columns {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
