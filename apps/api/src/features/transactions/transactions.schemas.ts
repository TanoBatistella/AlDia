import { z } from 'zod'
import { amountSchema, idSchema, isoDateSchema, kindSchema } from '../../lib/schemas.js'

const noteSchema = z
  .string()
  .trim()
  .max(140, { message: 'La nota puede tener hasta 140 caracteres.' })

export const createTransactionSchema = z.object({
  kind: kindSchema,
  categoryId: idSchema,
  amount: amountSchema,
  occurredOn: isoDateSchema,
  note: noteSchema.default(''),
})

export const updateTransactionSchema = z
  .object({
    kind: kindSchema,
    categoryId: idSchema,
    amount: amountSchema,
    occurredOn: isoDateSchema,
    note: noteSchema,
  })
  .partial()

export const SORTS = ['date_desc', 'date_asc', 'amount_desc', 'amount_asc'] as const

export const listTransactionsQuery = z.object({
  kind: kindSchema.optional(),
  categoryId: idSchema.optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  q: z.string().trim().max(80).optional(),
  sort: z.enum(SORTS).default('date_desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuery>
