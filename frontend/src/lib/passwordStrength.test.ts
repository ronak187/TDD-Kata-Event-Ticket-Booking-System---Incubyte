import { describe, expect, it } from 'vitest'
import { getPasswordStrength } from './passwordStrength'

describe('getPasswordStrength', () => {
    it('shows nothing for an empty password', () => {
        expect(getPasswordStrength('')).toEqual({ score: 0, label: '' })
    })

    it('flags passwords under 8 characters', () => {
        expect(getPasswordStrength('short')).toEqual({ score: 1, label: 'Too short' })
    })

    it.each([
        ['abcdefgh', 1, 'Weak'],
        ['abcdefg1', 2, 'Fair'],
        ['Abcdefg1', 3, 'Good'],
        ['Correct-Horse-Battery9', 4, 'Strong'],
    ])('rates %s as %s', (password, score, label) => {
        expect(getPasswordStrength(password)).toEqual({ score, label })
    })
})