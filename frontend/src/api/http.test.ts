import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './errors'
import { request } from './http'
import { session } from './session'

const fetchMock = vi.fn()

async function failureOf(promise: Promise<unknown>): Promise<ApiError> {
    try {
        await promise
    } catch (error) {
        return error as ApiError
    }
    throw new Error('Expected the request to fail, but it succeeded')
}

function reply(status: number, body?: unknown) {
    return new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    })
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    localStorage.clear()
    session.setUnauthorizedHandler(null)
})

afterEach(() => {
    fetchMock.mockReset()
    vi.unstubAllGlobals()
})

describe('request', () => {
    it('sends the bearer token on authenticated requests', async () => {
        session.setToken('abc123')
        fetchMock.mockResolvedValue(reply(200, []))
        await request('/api/events')
        const [, init] = fetchMock.mock.calls[0]
        expect(init.headers.Authorization).toBe('Bearer abc123')
    })

    it('does not send the token when auth is false', async () => {
        session.setToken('abc123')
        fetchMock.mockResolvedValue(reply(200, {}))
        await request('/api/auth/login', { method: 'POST', body: { email: 'a@b.co' }, auth: false })
        const [, init] = fetchMock.mock.calls[0]
        expect(init.headers.Authorization).toBeUndefined()
        expect(init.headers['Content-Type']).toBe('application/json')
        expect(init.body).toBe(JSON.stringify({ email: 'a@b.co' }))
    })

    it('builds the query string and skips empty values but keeps zero', async () => {
        fetchMock.mockResolvedValue(reply(200, []))
        await request('/api/events/search', {
            query: { name: 'rock', venue: '', category: undefined, min_price: 0 },
        })
        expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:8000/api/events/search?name=rock&min_price=0')
    })

    it('returns undefined for 204 responses', async () => {
        fetchMock.mockResolvedValue(reply(204))
        await expect(request('/api/events/1', { method: 'DELETE' })).resolves.toBeUndefined()
    })

    it('throws an ApiError carrying the backend message', async () => {
        fetchMock.mockResolvedValue(reply(409, { detail: 'This event is sold out' }))
        const error = await failureOf(request('/api/events/1/book', { method: 'POST', body: { tickets: 1 } }))
        expect(error).toBeInstanceOf(ApiError)
        expect(error.status).toBe(409)
        expect(error.message).toBe('This event is sold out')
    })

    it('notifies the session handler on 401 for authenticated requests', async () => {
        const handler = vi.fn()
        session.setUnauthorizedHandler(handler)
        fetchMock.mockResolvedValue(reply(401, { detail: 'Invalid or expired token' }))
        await expect(request('/api/events')).rejects.toBeInstanceOf(ApiError)
        expect(handler).toHaveBeenCalledOnce()
    })

    it('does not log the user out when login itself returns 401', async () => {
        const handler = vi.fn()
        session.setUnauthorizedHandler(handler)
        fetchMock.mockResolvedValue(reply(401, { detail: 'Invalid email or password' }))
        await expect(request('/api/auth/login', { method: 'POST', auth: false })).rejects.toThrow(
            'Invalid email or password',
        )
        expect(handler).not.toHaveBeenCalled()
    })

    it('turns network failures into a friendly ApiError with status 0', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
        const error = await failureOf(request('/api/events'))
        expect(error).toBeInstanceOf(ApiError)
        expect(error.status).toBe(0)
        expect(error.message).toMatch(/cannot reach the server/i)
    })
})