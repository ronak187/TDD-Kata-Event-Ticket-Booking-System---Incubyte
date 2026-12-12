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