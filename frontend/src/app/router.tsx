import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { AdminEventsPage } from '@/features/admin/AdminEventsPage.tsx'
import { LoginPage } from '@/features/auth/LoginPage.tsx'
import { RegisterPage } from '@/features/auth/RegisterPage.tsx'
import { MyBookingsPage } from '@/features/bookings/MyBookingsPage.tsx'
import { EventsPage } from '@/features/events/EventsPage.tsx'
import { AppLayout } from './layouts/AppLayout.tsx'
import { NotFoundPage } from './NotFoundPage.tsx'

// Exported separately so tests can mount the same routes in a memory router.
export const routes: RouteObject[] = [
    {
        element: <AppLayout />,
        children: [
            { index: true, element: <EventsPage /> },
            { path: 'login', element: <LoginPage /> },
            { path: 'register', element: <RegisterPage /> },
            { path: 'bookings', element: <MyBookingsPage /> },
            { path: 'admin/events', element: <AdminEventsPage /> },
            { path: '*', element: <NotFoundPage /> },
        ],
    },
]

export const router = createBrowserRouter(routes)