import { request } from './http'
import type { AuthResponse, User } from './types'

export const authApi = {
    register: (input: { name: string; email: string; password: string }) =>
        request<User>('/api/auth/register', { method: 'POST', body: input, auth: false }),

    login: (input: { email: string; password: string }) =>
        request<AuthResponse>('/api/auth/login', { method: 'POST', body: input, auth: false }),
}