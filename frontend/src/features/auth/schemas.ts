import { z } from 'zod'

// Mirrors the backend: valid email, password of 8 to 72 characters.
const email = z.string().trim().min(1, 'Email is required').email('Enter a valid email address')

// bcrypt only reads the first 72 BYTES, so non-ASCII characters count for more than one.
const byteLength = (value: string) => new TextEncoder().encode(value).length

export const loginSchema = z.object({
    email,
    password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z
    .object({
        name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be 100 characters or fewer'),
        email,
        password: z
            .string()
            .min(8, 'Use at least 8 characters')
            .refine((value) => byteLength(value) <= 72, 'Password is too long (72 bytes maximum)'),
        confirmPassword: z.string().min(1, 'Please confirm your password'),
    })
    .refine((values) => values.password === values.confirmPassword, {
        path: ['confirmPassword'],
        message: 'Passwords do not match',
    })

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>