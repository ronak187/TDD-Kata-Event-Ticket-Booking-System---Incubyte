import { ApiError, parseErrorBody } from './errors'
import { session } from './session'

const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

type Query = Record<string, string | number | boolean | null | undefined>

export interface RequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    body?: unknown
    query?: Query
    /** false for login/register: no token is sent and a 401 does not log the user out. */
    auth?: boolean
    signal?: AbortSignal
}

function buildUrl(path: string, query?: Query): string {
    const url = new URL(`${BASE_URL}${path}`)
    for (const [key, value] of Object.entries(query ?? {})) {
        if (value === undefined || value === null || value === '') continue // keeps 0 and false
        url.searchParams.set(key, String(value))
    }
    return url.toString()
}

export async function request<T>(
    path: string,
    { method = 'GET', body, query, auth = true, signal }: RequestOptions = {},
): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const token = auth ? session.getToken() : null
    if (token) headers.Authorization = `Bearer ${token}`

    let response: Response
    try {
        response = await fetch(buildUrl(path, query), {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal,
        })
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error
        throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
    }

    if (response.status === 204) return undefined as T

    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) {
        if (response.status === 401 && auth) session.notifyUnauthorized()
        throw parseErrorBody(response.status, payload)
    }
    return payload as T
}