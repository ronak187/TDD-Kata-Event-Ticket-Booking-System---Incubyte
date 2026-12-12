import type { RouteObject } from 'react-router-dom'
import { AdminEventsPage } from '@/features/admin/AdminEventsPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { GuestOnly, RequireAdmin, RequireAuth } from '@/features/auth/route-guards'
import { MyBookingsPage } from '@/features/bookings/MyBookingsPage'
import { EventsPage } from '@/features/events/EventsPage'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { NotFoundPage } from './NotFoundPage'

export const routes: RouteObject[] = [
    {
        element: <GuestOnly />,
        children: [
            {
                element: <AuthLayout />,
                children: [
                    { path: 'login', element: <LoginPage /> },
                    { path: 'register', element: <RegisterPage /> },
                ],
            },
        ],
    },
    {
        element: <RequireAuth />,
        children: [
            {
                element: <AppLayout />,
                children: [
                    { index: true, element: <EventsPage /> },
                    { path: 'bookings', element: <MyBookingsPage /> },
                    {
                        element: <RequireAdmin />,
                        children: [{ path: 'admin/events', element: <AdminEventsPage /> }],
                    },
                ],
            },
        ],
    },
    { path: '*', element: <NotFoundPage /> },
]