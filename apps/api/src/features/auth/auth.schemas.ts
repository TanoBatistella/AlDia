import { z } from 'zod'

const emailSchema = z
  .string({ message: 'Ingresá tu email.' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: 'El email no es válido.' }))

export const registerSchema = z.object({
  name: z
    .string({ message: 'Ingresá tu nombre.' })
    .trim()
    .min(2, { message: 'El nombre tiene que tener al menos 2 letras.' })
    .max(60, { message: 'El nombre puede tener hasta 60 caracteres.' }),
  email: emailSchema,
  password: z
    .string({ message: 'Ingresá una contraseña.' })
    .min(8, { message: 'La contraseña tiene que tener al menos 8 caracteres.' })
    .max(72, { message: 'La contraseña puede tener hasta 72 caracteres.' }),
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ message: 'Ingresá tu contraseña.' }).min(1, { message: 'Ingresá tu contraseña.' }),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
