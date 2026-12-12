import { describe, expect, it } from 'vitest'
import { makeJwt } from '@/test/helpers'
import { getTokenExpiry, isTokenExpired } from './jwt'

describe('jwt helpers', () => {
    it('reads the expiry in milliseconds', () => {
        const before = Date.now()
        const expiry = getTokenExpiry(makeJwt(60))!
        expect(expiry).toBeGreaterThan(before + 59_000)
        expect(expiry).toBeLessThanOrEqual(Date.now() + 61_000)
    })

    it('treats a future token as valid and a past token as expired', () => {
        expect(isTokenExpired(makeJwt(60))).toBe(false)
        expect(isTokenExpired(makeJwt(-60))).toBe(true)
    })

    it('treats unreadable tokens as expired', () => {
        expect(getTokenExpiry('garbage')).toBeNull()
        expect(isTokenExpired('garbage')).toBe(true)
        expect(isTokenExpired('a.%%%.c')).toBe(true)
    })

    it('treats a token without an expiry claim as expired', () => {
        const payload = btoa(JSON.stringify({ sub: '1' }))
        expect(isTokenExpired(`x.${payload}.y`)).toBe(true)
    })
})