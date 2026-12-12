import { describe, expect, it } from 'vitest'
import { safeRedirectPath } from './redirect'

describe('safeRedirectPath', () => {
    it('allows same-site paths, including query strings', () => {
        expect(safeRedirectPath('/bookings')).toBe('/bookings')
        expect(safeRedirectPath('/?category=concert')).toBe('/?category=concert')
    })

    it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'bookings', 42, null, undefined])(
        'falls back for unsafe value %s',
        (value) => {
            expect(safeRedirectPath(value)).toBe('/')
        },
    )

    it('never sends a signed-in user back to the auth pages', () => {
        expect(safeRedirectPath('/login')).toBe('/')
        expect(safeRedirectPath('/register')).toBe('/')
    })

    it('supports a custom fallback', () => {
        expect(safeRedirectPath(undefined, '/bookings')).toBe('/bookings')
    })
})