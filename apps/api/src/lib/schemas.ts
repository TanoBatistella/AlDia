import { z } from 'zod'
import { isMonth, todayIso } from './dates.js'

export const idSchema = z.uuid({ message: 'El identificador no es válido.' })

export const idParams = z.object({ id: idSchema })

export const kindSchema = z.enum(['expense', 'income'], { message: 'El tipo tiene que ser gasto o ingreso.' })

export const isoDateSchema = z.iso.date({ message: 'La fecha no es válida.' })

export const monthSchema = z
  .string()
  .refine(isMonth, { message: 'El mes tiene que tener el formato AAAA-MM.' })

export const monthQuery = z.object({
  month: monthSchema.optional().transform((value) => value ?? todayIso().slice(0, 7)),
})

export const amountSchema = z.coerce
  .number({ message: 'El monto tiene que ser un número.' })
  .min(0.01, { message: 'El monto tiene que ser mayor a cero.' })
  .max(999_999_999_999, { message: 'El monto es demasiado grande.' })
  .transform((value) => Math.round(value * 100) / 100)
