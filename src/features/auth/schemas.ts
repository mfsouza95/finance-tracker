import { z } from 'zod/mini'

export const emailSchema = z.email('Informe um e-mail válido')
const password = z.string().check(
  z.minLength(6, 'A senha deve ter pelo menos 6 caracteres'),
)

export const signInSchema = z.object({
  email: emailSchema,
  password,
  confirmPassword: z.optional(z.string()),
})

export const resetPasswordSchema = z.object({
  password,
  confirmPassword: z.string(),
})
