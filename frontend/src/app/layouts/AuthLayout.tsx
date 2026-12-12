import { Outlet } from 'react-router-dom'
import { CalendarCheck, ShieldCheck, Zap } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { SpotlightBackdrop } from '@/components/decor/SpotlightBackdrop'
import { TicketMock } from '@/features/auth/TicketMock'

const perks = [
    { icon: Zap, text: 'Book in seconds, no queues' },
    { icon: CalendarCheck, text: 'Cancel any time before the event starts' },
    { icon: ShieldCheck, text: 'Secure sign-in and private bookings' },
]

export function AuthLayout() {
    return (
        <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
            <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border p-12 lg:flex">
                <SpotlightBackdrop />
                <Logo className="relative" />
                <div className="relative space-y-10">
                    <div>
                        <h2 className="max-w-md text-4xl font-extrabold leading-tight">
                            Every great night starts with <span className="text-gold-gradient">a ticket.</span>
                        </h2>
                        <p className="mt-4 max-w-md text-muted">
                            Find concerts, conferences, sports and theatre, and lock in your seats before they're gone.
                        </p>
                    </div>
                    <TicketMock />
                    <ul className="space-y-3 text-sm text-muted">
                        {perks.map(({ icon: Icon, text }) => (
                            <li key={text} className="flex items-center gap-3">
                                <Icon className="size-4 text-accent-400" aria-hidden />
                                {text}
                            </li>
                        ))}
                    </ul>
                </div>
                <p className="relative text-xs text-muted/70">© {new Date().getFullYear()} Eventide</p>
            </aside>

            <main className="relative flex items-center justify-center px-4 py-10 sm:px-8">
                <SpotlightBackdrop className="lg:hidden" />
                <div className="relative w-full max-w-md animate-fade-up">
                    <div className="mb-8 lg:hidden">
                        <Logo />
                    </div>
                    <div className="glass rounded-3xl p-7 shadow-pop sm:p-9">
                        <Outlet />
                    </div>
                </div>
            </main>
        </div>
    )
}