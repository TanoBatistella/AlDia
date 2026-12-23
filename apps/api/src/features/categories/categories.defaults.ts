export const CATEGORY_ICONS = [
  'shopping-cart',
  'house',
  'zap',
  'car',
  'utensils',
  'heart-pulse',
  'clapperboard',
  'repeat',
  'shirt',
  'laptop',
  'plane',
  'graduation-cap',
  'paw-print',
  'circle-ellipsis',
  'briefcase',
  'sparkles',
  'tag',
  'piggy-bank',
  'gift',
  'baby',
  'dumbbell',
  'fuel',
  'coffee',
  'receipt',
  'wallet',
  'landmark',
] as const

export type CategoryIcon = (typeof CATEGORY_ICONS)[number]

export interface CategoryTemplate {
  kind: 'expense' | 'income'
  name: string
  color: string
  icon: CategoryIcon
}

export const DEFAULT_CATEGORIES: CategoryTemplate[] = [
  { kind: 'expense', name: 'Supermercado', color: '#10b981', icon: 'shopping-cart' },
  { kind: 'expense', name: 'Vivienda', color: '#0891b2', icon: 'house' },
  { kind: 'expense', name: 'Servicios', color: '#f59e0b', icon: 'zap' },
  { kind: 'expense', name: 'Transporte', color: '#6366f1', icon: 'car' },
  { kind: 'expense', name: 'Comida afuera', color: '#f97366', icon: 'utensils' },
  { kind: 'expense', name: 'Salud', color: '#ef4444', icon: 'heart-pulse' },
  { kind: 'expense', name: 'Entretenimiento', color: '#22c55e', icon: 'clapperboard' },
  { kind: 'expense', name: 'Suscripciones', color: '#8b5cf6', icon: 'repeat' },
  { kind: 'expense', name: 'Ropa', color: '#ec4899', icon: 'shirt' },
  { kind: 'expense', name: 'Tecnología', color: '#06b6d4', icon: 'laptop' },
  { kind: 'expense', name: 'Viajes', color: '#14b8a6', icon: 'plane' },
  { kind: 'expense', name: 'Educación', color: '#a855f7', icon: 'graduation-cap' },
  { kind: 'expense', name: 'Mascotas', color: '#d97706', icon: 'paw-print' },
  { kind: 'expense', name: 'Otros', color: '#94a3b8', icon: 'circle-ellipsis' },
  { kind: 'income', name: 'Sueldo', color: '#059669', icon: 'briefcase' },
  { kind: 'income', name: 'Trabajos extra', color: '#0d9488', icon: 'sparkles' },
  { kind: 'income', name: 'Ventas', color: '#f59e0b', icon: 'tag' },
  { kind: 'income', name: 'Otros ingresos', color: '#64748b', icon: 'piggy-bank' },
]
