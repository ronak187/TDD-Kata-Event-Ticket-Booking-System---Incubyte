export interface PasswordStrength {
    /** 0 = empty, 1-4 = weak to strong */
    score: 0 | 1 | 2 | 3 | 4
    label: string
}

/** A quick hint for users, not a security control: the server enforces the real rules. */
export function getPasswordStrength(password: string): PasswordStrength {
    if (!password) return { score: 0, label: '' }
    if (password.length < 8) return { score: 1, label: 'Too short' }

    const extras = [
        password.length >= 12,
        /[a-z]/.test(password) && /[A-Z]/.test(password),
        /\d/.test(password),
        /[^A-Za-z0-9]/.test(password),
    ].filter(Boolean).length

    if (extras === 0) return { score: 1, label: 'Weak' }
    if (extras === 1) return { score: 2, label: 'Fair' }
    if (extras === 2) return { score: 3, label: 'Good' }
    return { score: 4, label: 'Strong' }
}