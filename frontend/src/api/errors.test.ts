import { describe, expect, it } from 'vitest'
import { ApiError, parseErrorBody } from './errors'

describe('parseErrorBody', () => {
    it('uses a string detail from a domain error as the message', () => {
        const error = parseErrorBody(409, { detail: 'An event with this code already exists' })
        expect(error).toBeInstanceOf(ApiError)
        expect(error.status).toBe(409)
        expect(error.message).toBe('An event with this code already exists')
        expect(error.fieldErrors).toEqual({})
    })

    it('maps FastAPI validation errors to field errors', () => {
        const error = parseErrorBody(422, {
            detail: [
                { loc: ['body', 'email'], msg: 'value is not a valid email address' },
                { loc: ['body', 'password'], msg: 'String should have at least 8 characters' },
            ],
        })
        expect(error.fieldErrors).toEqual({
            email: 'value is not a valid email address',
            password: 'String should have at least 8 characters',
        })
        expect(error.message).toBe('Please check the highlighted fields.')
    })

    it('keeps model-level errors under _form and strips the pydantic prefix', () => {
        const error = parseErrorBody(422, {
            detail: [{ loc: ['body'], msg: 'Value error, ends_at must be after starts_at' }],
        })
        expect(error.fieldErrors._form).toBe('ends_at must be after starts_at')
        expect(error.message).toBe('ends_at must be after starts_at')
    })

    it('keeps only the first message per field', () => {
        const error = parseErrorBody(422, {
            detail: [
                { loc: ['body', 'price'], msg: 'first' },
                { loc: ['body', 'price'], msg: 'second' },
            ],
        })
        expect(error.fieldErrors.price).toBe('first')
    })

    it('falls back to friendly messages when the body has no detail', () => {
        expect(parseErrorBody(500, null).message).toMatch(/something went wrong/i)
        expect(parseErrorBody(403, null).message).toMatch(/permission/i)
        expect(parseErrorBody(404, {}).message).toMatch(/could not find/i)
    })
})