import { z } from 'zod'
import { idSchema, kindSchema } from '../../lib/schemas.js'
import { CATEGORY_ICONS } from './categories.defaults.js'

const nameSchema = z
  .string({ message: 'Poné un nombre para la categoría.' })
  .trim()
  .min(1, { message: 'Poné un nombre para la categoría.' })
  .max(40, { message: 'El nombre puede tener hasta 40 caracteres.' })

const colorSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^#[0-9a-f]{6}$/, { message: 'El color no es válido.' })

const iconSchema = z.enum(CATEGORY_ICONS, { message: 'El ícono no es válido.' })

export const createCategorySchema = z.object({
  kind: kindSchema,
  name: nameSchema,
  color: colorSchema,
  icon: iconSchema,
})

export const updateCategorySchema = z
  .object({ name: nameSchema, color: colorSchema, icon: iconSchema })
  .partial()

export const deleteCategoryQuery = z.object({ moveTo: idSchema.optional() })

export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>
