import { describe, expect, it } from 'vitest'
import { loginSchema, registerSchema } from './schemas'

const validRegistration = {
    name: 'Asha Rao',
    email: 'asha@example.com',
    password: 'StrongPass123',
    confirmPassword: 'StrongPass123',
}

function messages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
    return result.error?.issues.map((issue) => issue.message) ?? []
}

describe('loginSchema', () => {
    it('accepts valid credentials and trims the email', () => {
        const result = loginSchema.safeParse({ email: '  asha@example.com ', password: 'x' })
        expect(result.success).toBe(true)
        expect(result.data?.email).toBe('asha@example.com')
    })

    it('requires both fields', () => {
        expect(messages(loginSchema.safeParse({ email: '', password: '' }))).toEqual(
            expect.arrayContaining(['Email is required', 'Password is required']),
        )
    })

    it('rejects a malformed email', () => {
        expect(messages(loginSchema.safeParse({ email: 'nope', password: 'x' }))).toContain(
            'Enter a valid email address',
        )
    })
})

describe('registerSchema', () => {
    it('accepts a valid registration', () => {
        expect(registerSchema.safeParse(validRegistration).success).toBe(true)
    })

    it('rejects a blank name and a name over 100 characters', () => {
        expect(messages(registerSchema.safeParse({ ...validRegistration, name: '   ' }))).toContain('Name is required')
        expect(registerSchema.safeParse({ ...validRegistration, name: 'a'.repeat(101) }).success).toBe(false)
    })

    it('rejects passwords shorter than 8 characters', () => {
        const result = registerSchema.safeParse({ ...validRegistration, password: 'short', confirmPassword: 'short' })
        expect(messages(result)).toContain('Use at least 8 characters')
    })

    it('accepts exactly 72 bytes and rejects more', () => {
        const ok = 'a'.repeat(72)
        expect(registerSchema.safeParse({ ...validRegistration, password: ok, confirmPassword: ok }).success).toBe(true)
        const tooLong = 'a'.repeat(73)
        expect(
            registerSchema.safeParse({ ...validRegistration, password: tooLong, confirmPassword: tooLong }).success,
        ).toBe(false)
    })

    it('counts bytes, not characters, for non-ASCII passwords', () => {
        const multibyte = 'é'.repeat(37) // 37 characters but 74 bytes
        const result = registerSchema.safeParse({ ...validRegistration, password: multibyte, confirmPassword: multibyte })
        expect(messages(result)).toContain('Password is too long (72 bytes maximum)')
    })

    it('requires the confirmation to match, reporting it on the confirm field', () => {
        const result = registerSchema.safeParse({ ...validRegistration, confirmPassword: 'Different123' })
        expect(result.error?.issues[0]).toMatchObject({ path: ['confirmPassword'], message: 'Passwords do not match' })
    })
})