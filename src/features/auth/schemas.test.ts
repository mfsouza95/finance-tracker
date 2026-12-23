import { describe, expect, it } from 'vitest'
import { resetPasswordSchema, signInSchema } from './schemas'

describe('authentication forms', () => {
  it('accepts sign-in without confirmation and retains email/password checks', () => {
    const valid = { email: 'test@example.org', password: '123456' }
    expect(signInSchema.safeParse(valid).success).toBe(true)
    expect(signInSchema.safeParse({ ...valid, email: 'invalid' }).success).toBe(false)
    expect(signInSchema.safeParse({ ...valid, password: '12345' }).success).toBe(false)
  })

  it('requires the confirmation field for recovery', () => {
    const password = '123456'
    expect(resetPasswordSchema.safeParse({ password }).success).toBe(false)
    expect(resetPasswordSchema.safeParse({ password, confirmPassword: password }).success).toBe(true)
  })
})
