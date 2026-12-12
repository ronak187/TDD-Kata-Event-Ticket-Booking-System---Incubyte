import type { ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '@/api/auth.api'
import { ApiError } from '@/api/errors'
import { session } from '@/api/session'
import { makeJwt, seedSession, testAdmin, testUser } from '@/test/helpers'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './auth-context'

vi.mock('@/api/auth.api', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }))

const apiLogin = vi.mocked(authApi.login)
const apiRegister = vi.mocked(authApi.register)

let queryClient: QueryClient

function wrapper({ children }: { children: ReactNode }) {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>{children}</AuthProvider>
        </QueryClientProvider>
    )
}

function setup() {
    return renderHook(() => useAuth(), { wrapper })
}

function loginResponse(user = testUser) {
    return { access_token: makeJwt(), token_type: 'bearer' as const, user }
}

beforeEach(() => {
    localStorage.clear()
    vi.resetAllMocks()
    queryClient = new QueryClient()
})

afterEach(() => {
    vi.useRealTimers()
})

describe('AuthProvider', () => {
    it('starts signed out when nothing is stored', () => {
        const { result } = setup()
        expect(result.current.isAuthenticated).toBe(false)
        expect(result.current.user).toBeNull()
    })

    it('restores a saved session', () => {
        seedSession(testAdmin)
        const { result } = setup()
        expect(result.current.user).toEqual(testAdmin)
        expect(result.current.isAdmin).toBe(true)
    })

    it('ignores and clears an expired saved session', () => {
        seedSession(testUser, -60)
        const { result } = setup()
        expect(result.current.isAuthenticated).toBe(false)
        expect(session.getToken()).toBeNull()
        expect(session.getUser()).toBeNull()
    })

    it('stores the token and user after login', async () => {
        apiLogin.mockResolvedValue(loginResponse())
        const { result } = setup()
        await act(() => result.current.login({ email: testUser.email, password: 'StrongPass123' }))
        expect(result.current.user).toEqual(testUser)
        expect(result.current.isAdmin).toBe(false)
        expect(session.getToken()).toBeTruthy()
        expect(session.getUser()).toEqual(testUser)
    })

    it('exposes the admin role after an admin logs in', async () => {
        apiLogin.mockResolvedValue(loginResponse(testAdmin))
        const { result } = setup()
        await act(() => result.current.login({ email: testAdmin.email, password: 'StrongPass123' }))
        expect(result.current.isAdmin).toBe(true)
    })

    it('stays signed out and rethrows when login fails', async () => {
        apiLogin.mockRejectedValue(new ApiError(401, 'Invalid email or password'))
        const { result } = setup()
        await expect(
            act(() => result.current.login({ email: 'a@b.co', password: 'wrong-password' })),
        ).rejects.toThrow('Invalid email or password')
        expect(result.current.isAuthenticated).toBe(false)
        expect(session.getToken()).toBeNull()
    })

    it('signs the new user in automatically after registering', async () => {
        apiRegister.mockResolvedValue(testUser)
        apiLogin.mockResolvedValue(loginResponse())
        const { result } = setup()
        let signedIn: boolean | undefined
        await act(async () => {
            signedIn = await result.current.register({ name: 'Asha', email: testUser.email, password: 'StrongPass123' })
        })
        expect(signedIn).toBe(true)
        expect(result.current.isAuthenticated).toBe(true)
    })

    it('reports false when the account is created but automatic sign-in fails', async () => {
        apiRegister.mockResolvedValue(testUser)
        apiLogin.mockRejectedValue(new ApiError(0, 'Cannot reach the server'))
        const { result } = setup()
        let signedIn: boolean | undefined
        await act(async () => {
            signedIn = await result.current.register({ name: 'Asha', email: testUser.email, password: 'StrongPass123' })
        })
        expect(signedIn).toBe(false)
        expect(result.current.isAuthenticated).toBe(false)
    })

    it('rethrows registration errors such as a duplicate email', async () => {
        apiRegister.mockRejectedValue(new ApiError(409, 'A user with this email already exists'))
        const { result } = setup()
        await expect(
            act(() => result.current.register({ name: 'Asha', email: testUser.email, password: 'StrongPass123' })),
        ).rejects.toMatchObject({ status: 409 })
        expect(apiLogin).not.toHaveBeenCalled()
    })

    it('clears the session and cached data on logout', () => {
        seedSession()
        queryClient.setQueryData(['events'], [{ id: 1 }])
        const { result } = setup()
        act(() => result.current.logout())
        expect(result.current.isAuthenticated).toBe(false)
        expect(session.getToken()).toBeNull()
        expect(queryClient.getQueryData(['events'])).toBeUndefined()
    })

    it('signs out when the API reports an invalid session', () => {
        seedSession()
        const { result } = setup()
        act(() => session.notifyUnauthorized())
        expect(result.current.isAuthenticated).toBe(false)
        expect(session.getToken()).toBeNull()
    })

    it('signs out automatically when the token expires', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2030-01-01T12:00:00Z'))
        seedSession(testUser, 60)
        const { result } = setup()
        expect(result.current.isAuthenticated).toBe(true)
        act(() => {
            vi.advanceTimersByTime(61_000)
        })
        expect(result.current.isAuthenticated).toBe(false)
        expect(session.getToken()).toBeNull()
    })
})