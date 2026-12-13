import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi } from '@/api/auth.api'
import { ApiError } from '@/api/errors'
import { session } from '@/api/session'
import { renderApp } from '@/test/render'

import { bookingsApi } from '@/api/bookings.api'
import { eventsApi } from '@/api/events.api'
import { statsApi } from '@/api/stats.api'
import { emptyStats, makeJwt, seedSession, testAdmin, testUser } from '@/test/helpers'

vi.mock('@/api/auth.api', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }))
vi.mock('@/api/events.api', () => ({
    eventsApi: { list: vi.fn(), search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
}))
vi.mock('@/api/bookings.api', () => ({ bookingsApi: { book: vi.fn(), mine: vi.fn(), cancel: vi.fn() } }))
vi.mock('@/api/stats.api', () => ({ statsApi: { get: vi.fn() } }))

beforeEach(() => {
    localStorage.clear()
    vi.resetAllMocks()
    // The pages behind the guards load data; give them harmless empty answers.
    vi.mocked(eventsApi.list).mockResolvedValue([])
    vi.mocked(eventsApi.search).mockResolvedValue([])
    vi.mocked(bookingsApi.mine).mockResolvedValue([])
    vi.mocked(statsApi.get).mockResolvedValue(emptyStats)
})

const EVENTS_HEADING = /find your next/i

const apiLogin = vi.mocked(authApi.login)
const apiRegister = vi.mocked(authApi.register)

const heading = (name: string | RegExp) => screen.findByRole('heading', { name, level: 1 })

beforeEach(() => {
    localStorage.clear()
    vi.resetAllMocks()
})

async function fillLogin(email = 'asha@example.com', password = 'StrongPass123') {
    await userEvent.type(screen.getByLabelText(/^email$/i), email)
    await userEvent.type(screen.getByLabelText(/^password$/i), password)
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
}

describe('route protection', () => {
    it('sends a signed-out visitor to the sign-in page', async () => {
        renderApp('/')
        expect(await heading('Welcome back')).toBeInTheDocument()
    })

    it('takes the visitor to the page they wanted after signing in', async () => {
        apiLogin.mockResolvedValue({ access_token: makeJwt(), token_type: 'bearer', user: testUser })
        renderApp('/bookings')
        await heading('Welcome back')
        await fillLogin()
        expect(await heading('My bookings')).toBeInTheDocument()
    })

    it('sends signed-in users away from the sign-in page', async () => {
        seedSession()
        renderApp('/login')
        expect(await heading(EVENTS_HEADING)).toBeInTheDocument()
    })

    it('keeps regular users out of the admin area', async () => {
        seedSession(testUser)
        renderApp('/admin/events')
        expect(await heading('Admins only')).toBeInTheDocument()
    })

    it('lets admins into the admin area and shows the Admin link', async () => {
        seedSession(testAdmin)
        renderApp('/admin/events')
        expect(await heading('Admin dashboard')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
    })

    it('hides the Admin link from regular users', async () => {
        seedSession(testUser)
        renderApp('/')
        await heading(EVENTS_HEADING)
        expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
    })

    it('shows a 404 page for unknown routes', async () => {
        renderApp('/nope')
        expect(await heading('This page left early')).toBeInTheDocument()
    })
})

describe('login', () => {
    it('signs in and lands on the events page', async () => {
        apiLogin.mockResolvedValue({ access_token: makeJwt(), token_type: 'bearer', user: testUser })
        renderApp('/login')
        await fillLogin()
        expect(await heading(EVENTS_HEADING)).toBeInTheDocument()
        expect(apiLogin).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'StrongPass123' })
        expect(session.getToken()).toBeTruthy()
    })

    it('validates before calling the API', async () => {
        renderApp('/login')
        await userEvent.click(await screen.findByRole('button', { name: /sign in/i }))
        expect(await screen.findByText('Email is required')).toBeInTheDocument()
        expect(screen.getByText('Password is required')).toBeInTheDocument()
        expect(apiLogin).not.toHaveBeenCalled()
    })

    it('shows the server message and stays on the page when credentials are wrong', async () => {
        apiLogin.mockRejectedValue(new ApiError(401, 'Invalid email or password'))
        renderApp('/login')
        await fillLogin('asha@example.com', 'WrongPass123')
        expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
        expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
        expect(session.getToken()).toBeNull()
    })

    it('can reveal the password', async () => {
        renderApp('/login')
        const input = await screen.findByLabelText(/^password$/i)
        expect(input).toHaveAttribute('type', 'password')
        await userEvent.click(screen.getByRole('button', { name: /show password/i }))
        expect(input).toHaveAttribute('type', 'text')
    })
})

describe('register', () => {
    async function fillRegister(overrides: Partial<Record<'confirm', string>> = {}) {
        await userEvent.type(await screen.findByLabelText(/full name/i), 'Asha Rao')
        await userEvent.type(screen.getByLabelText(/^email$/i), 'asha@example.com')
        await userEvent.type(screen.getByLabelText(/^password$/i), 'StrongPass123')
        await userEvent.type(screen.getByLabelText(/confirm password/i), overrides.confirm ?? 'StrongPass123')
        await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    }

    it('creates the account, signs in and lands on the events page', async () => {
        apiRegister.mockResolvedValue(testUser)
        apiLogin.mockResolvedValue({ access_token: makeJwt(), token_type: 'bearer', user: testUser })
        renderApp('/register')
        await fillRegister()
        expect(await heading(EVENTS_HEADING)).toBeInTheDocument()
        expect(apiRegister).toHaveBeenCalledWith({
            name: 'Asha Rao',
            email: 'asha@example.com',
            password: 'StrongPass123',
        })
    })

    it('does not send the password confirmation to the API', async () => {
        apiRegister.mockResolvedValue(testUser)
        apiLogin.mockResolvedValue({ access_token: makeJwt(), token_type: 'bearer', user: testUser })
        renderApp('/register')
        await fillRegister()
        await heading(EVENTS_HEADING)
        expect(apiRegister.mock.calls[0][0]).not.toHaveProperty('confirmPassword')
    })

    it('blocks mismatched passwords before calling the API', async () => {
        renderApp('/register')
        await fillRegister({ confirm: 'Different123' })
        expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
        expect(apiRegister).not.toHaveBeenCalled()
    })

    it('shows a duplicate email on the email field', async () => {
        apiRegister.mockRejectedValue(new ApiError(409, 'A user with this email already exists'))
        renderApp('/register')
        await fillRegister()
        expect(await screen.findByText('A user with this email already exists')).toBeInTheDocument()
        expect(screen.getByLabelText(/^email$/i)).toHaveAttribute('aria-invalid', 'true')
        expect(apiLogin).not.toHaveBeenCalled()
    })

    it('maps backend validation errors onto the fields', async () => {
        apiRegister.mockRejectedValue(
            new ApiError(422, 'Please check the highlighted fields.', { email: 'value is not a valid email address' }),
        )
        renderApp('/register')
        await fillRegister()
        expect(await screen.findByText('value is not a valid email address')).toBeInTheDocument()
    })

    it('sends the user to sign in if the account was created but automatic sign-in failed', async () => {
        apiRegister.mockResolvedValue(testUser)
        apiLogin.mockRejectedValue(new ApiError(0, 'Cannot reach the server'))
        renderApp('/register')
        await fillRegister()
        expect(await heading('Welcome back')).toBeInTheDocument()
    })

    it('shows the password strength while typing', async () => {
        renderApp('/register')
        await userEvent.type(await screen.findByLabelText(/^password$/i), 'Correct-Horse-Battery9')
        expect(await screen.findByText(/password strength: strong/i)).toBeInTheDocument()
    })
})

describe('signing out', () => {
    it('signs out from the account menu and returns to the sign-in page', async () => {
        seedSession()
        renderApp('/')
        await heading(EVENTS_HEADING)
        await userEvent.click(screen.getByRole('button', { name: /account menu/i }))
        await userEvent.click(await screen.findByRole('menuitem', { name: /sign out/i }))
        expect(await heading('Welcome back')).toBeInTheDocument()
        await waitFor(() => expect(session.getToken()).toBeNull())
    })

    it('shows the signed-in user in the account menu', async () => {
        seedSession(testAdmin)
        renderApp('/')
        await userEvent.click(await screen.findByRole('button', { name: /account menu/i }))
        expect(await screen.findByText('Admin Root')).toBeInTheDocument()
        expect(screen.getByText('admin@example.com')).toBeInTheDocument()
    })
})