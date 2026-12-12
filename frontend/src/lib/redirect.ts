/** Only same-site paths are allowed as a post-login destination (prevents open redirects). */
export function safeRedirectPath(from: unknown, fallback = '/'): string {
    if (typeof from !== 'string') return fallback
    if (!from.startsWith('/') || from.startsWith('//') || from.startsWith('/\\')) return fallback
    if (from === '/login' || from === '/register') return fallback
    return from
}