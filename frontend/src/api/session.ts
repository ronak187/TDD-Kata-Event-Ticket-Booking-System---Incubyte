import type { User } from './types'

const TOKEN_KEY = 'eventide.token'
const USER_KEY = 'eventide.user'

let unauthorizedHandler: (() => void) | null = null

function read(key: string): string | null {
    try {
        return localStorage.getItem(key)
    } catch {
        return null
    }
}

function write(key: string, value: string): void {
    try {
        localStorage.setItem(key, value)
    } catch {
        /* storage unavailable (private mode); the session just won't persist */
    }
}

function remove(key: string): void {
    try {
        localStorage.removeItem(key)
    } catch {
        /* nothing to clear */
    }
}

/** Token and user storage, plus a hook the auth feature uses to react to expired sessions. */
export const session = {
    getToken: (): string | null => read(TOKEN_KEY),
    setToken: (token: string): void => write(TOKEN_KEY, token),

    getUser(): User | null {
        const raw = read(USER_KEY)
        if (!raw) return null
        try {
            return JSON.parse(raw) as User
        } catch {
            return null
        }
    },
    setUser: (user: User): void => write(USER_KEY, JSON.stringify(user)),

    clearToken: (): void => remove(TOKEN_KEY),
    clear(): void {
        remove(TOKEN_KEY)
        remove(USER_KEY)
    },

    setUnauthorizedHandler(handler: (() => void) | null): void {
        unauthorizedHandler = handler
    },
    notifyUnauthorized(): void {
        unauthorizedHandler?.()
    },
}