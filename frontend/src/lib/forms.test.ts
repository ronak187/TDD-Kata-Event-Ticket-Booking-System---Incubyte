import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { applyApiErrors } from './forms'

type Values = { email: string; password: string }
const fields = ['email', 'password'] as const

describe('applyApiErrors', () => {
    it('puts backend field errors on the matching inputs and returns no form message', () => {
        const setError = vi.fn()
        const error = new ApiError(422, 'Please check the highlighted fields.', { email: 'invalid email' })
        expect(applyApiErrors<Values>(error, setError, fields)).toBeNull()
        expect(setError).toHaveBeenCalledWith('email', { type: 'server', message: 'invalid email' })
        expect(setError).toHaveBeenCalledTimes(1)
    })

    it('returns the message when no field matches', () => {
        const setError = vi.fn()
        const message = applyApiErrors<Values>(new ApiError(401, 'Invalid email or password'), setError, fields)
        expect(message).toBe('Invalid email or password')
        expect(setError).not.toHaveBeenCalled()
    })

    it('returns a generic message for unexpected errors', () => {
        expect(applyApiErrors<Values>(new Error('boom'), vi.fn(), fields)).toMatch(/something went wrong/i)
    })
})

import { getInitials } from './format'

describe('getInitials', () => {
    it.each([
        ['Asha Rao', 'AR'],
        ['madonna', 'M'],
        ['Mary Jane Watson', 'MW'],
        ['   ', '?'],
    ])('turns "%s" into "%s"', (name, initials) => {
        expect(getInitials(name)).toBe(initials)
    })
})