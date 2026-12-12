import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { authApi } from '@/api/auth.api'
import { session } from '@/api/session'
import type { User } from '@/api/types'
import { getTokenExpiry, isTokenExpired } from '@/lib/jwt'
import { AuthContext, type AuthContextValue } from './auth-context'

interface AuthState {
    token: string
    user: User
}

const MAX_TIMEOUT_MS = 2_147_483_647 // setTimeout limit (about 24 days)

/** Restores a saved session, discarding it if it is incomplete or already expired. */
function readStoredAuth(): AuthState | null {
    const token = session.getToken()
    const user = session.getUser()
    if (!token || !user || isTokenExpired(token)) {
        session.clear()
        return null
    }
    return { token, user }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient()
    const [auth, setAuth] = useState<AuthState | null>(readStoredAuth)

    const logout = useCallback(
        (reason: 'manual' | 'expired' = 'manual') => {
            // Several requests can fail with 401 at once; only the first should act.
            if (reason === 'expired' && !session.getToken()) return
            session.clear()
            setAuth(null)
            queryClient.clear() // never show the next user the previous user's data
            if (reason === 'expired') toast.info('Your session has expired. Please sign in again.')
        },
        [queryClient],
    )

    // Any 401 from the API means the token is no longer valid.
    useEffect(() => {
        session.setUnauthorizedHandler(() => logout('expired'))
        return () => session.setUnauthorizedHandler(null)
    }, [logout])

    // Sign out at the moment the token expires, instead of waiting for the next failed request.
    const token = auth?.token
    useEffect(() => {
        if (!token) return
        const expiry = getTokenExpiry(token)
        if (expiry === null) return
        const remaining = Math.max(expiry - Date.now(), 0)
        if (remaining > MAX_TIMEOUT_MS) return
        const timer = window.setTimeout(() => logout('expired'), remaining)
        return () => window.clearTimeout(timer)
    }, [token, logout])

    const login = useCallback<AuthContextValue['login']>(async (input) => {
        const response = await authApi.login(input)
        session.setToken(response.access_token)
        session.setUser(response.user)
        setAuth({ token: response.access_token, user: response.user })
        return response.user
    }, [])

    const register = useCallback<AuthContextValue['register']>(
        async (input) => {
            await authApi.register(input) // throws on 409 / 422 so the form can show it
            try {
                await login({ email: input.email, password: input.password })
                return true
            } catch {
                return false // the account exists; the user can sign in manually
            }
        },
        [login],
    )

    const value = useMemo<AuthContextValue>(
        () => ({
            user: auth?.user ?? null,
            isAuthenticated: auth !== null,
            isAdmin: auth?.user.role === 'admin',
            login,
            register,
            logout,
        }),
        [auth, login, register, logout],
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}