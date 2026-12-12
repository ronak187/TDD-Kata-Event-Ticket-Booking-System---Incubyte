const TOKEN_KEY = 'eventide.token'

let unauthorizedHandler: (() => void) | null = null

/** Token storage plus a hook the auth feature uses to react to expired sessions. */
export const session = {
    getToken(): string | null {
        try {
            return localStorage.getItem(TOKEN_KEY)
        } catch {
            return null
        }
    },
    setToken(token: string): void {
        try {
            localStorage.setItem(TOKEN_KEY, token)
        } catch {
            /* storage unavailable (private mode); the session just won't persist */
        }
    },
    clearToken(): void {
        try {
            localStorage.removeItem(TOKEN_KEY)
        } catch {
            /* nothing to clear */
        }
    },
    setUnauthorizedHandler(handler: (() => void) | null): void {
        unauthorizedHandler = handler
    },
    notifyUnauthorized(): void {
        unauthorizedHandler?.()
    },
}