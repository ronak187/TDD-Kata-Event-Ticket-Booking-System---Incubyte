import { createContext, useContext } from 'react'
import type { User } from '@/api/types'

export interface AuthContextValue {
    user: User | null
    isAuthenticated: boolean
    isAdmin: boolean
    login: (input: { email: string; password: string }) => Promise<User>
    /** Creates the account and signs in. Resolves to false if the account was created but sign-in failed. */
    register: (input: { name: string; email: string; password: string }) => Promise<boolean>
    logout: (reason?: 'manual' | 'expired') => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext)
    if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
    return context
}