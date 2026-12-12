function decodePayload(token: string): Record<string, unknown> | null {
    const part = token.split('.')[1]
    if (!part) return null
    try {
        const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
        const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
        return JSON.parse(atob(padded)) as Record<string, unknown>
    } catch {
        return null
    }
}

/** Expiry as epoch milliseconds, or null if the token can't be read. (Display only: the server decides.) */
export function getTokenExpiry(token: string): number | null {
    const exp = decodePayload(token)?.exp
    return typeof exp === 'number' ? exp * 1000 : null
}

/** Unreadable tokens count as expired, so a corrupted session is never trusted. */
export function isTokenExpired(token: string, now: number = Date.now()): boolean {
    const expiry = getTokenExpiry(token)
    return expiry === null || expiry <= now
}