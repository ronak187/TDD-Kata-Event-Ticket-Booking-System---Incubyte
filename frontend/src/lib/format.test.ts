import { describe, expect, it } from 'vitest'
import { formatMoney, formatRelativeTime } from './format'

describe('formatMoney', () => {
    it('shows two decimals only when needed', () => {
        expect(formatMoney(1498.5)).toContain('1,498.50')
        expect(formatMoney(500)).toContain('500')
        expect(formatMoney(500)).not.toContain('.00')
    })
})

describe('formatRelativeTime', () => {
    const now = new Date('2030-01-01T12:00:00Z')

    it('describes future events in days', () => {
        expect(formatRelativeTime('2030-01-04T12:00:00Z', now)).toBe('in 3 days')
    })

    it('describes events that already started', () => {
        expect(formatRelativeTime('2030-01-01T10:00:00Z', now)).toBe('2 hours ago')
    })

    it('uses minutes inside the last hour', () => {
        expect(formatRelativeTime('2030-01-01T12:30:00Z', now)).toBe('in 30 minutes')
    })
})