import { CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Booking } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { formatDateTime, formatMoney } from '@/lib/format'

interface BookingSuccessProps {
    booking: Booking
    onClose: () => void
}

export function BookingSuccess({ booking, onClose }: BookingSuccessProps) {
    return (
        <div className="animate-fade-up text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-full border border-success/40 bg-success/10 text-success">
                <CheckCircle2 className="size-9" aria-hidden />
            </span>
            <h3 className="mt-4 text-2xl font-extrabold">You're going!</h3>
            <p className="mt-1 text-sm text-muted">Your tickets are confirmed.</p>

            <div className="glass relative mt-6 rounded-2xl p-5 text-left">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-400">
                    Booking #{String(booking.id).padStart(5, '0')}
                </p>
                <p className="mt-1 font-display text-lg font-bold">{booking.event.name}</p>
                <p className="text-sm text-muted">
                    {booking.event.venue} · {formatDateTime(booking.event.starts_at)}
                </p>
                <div className="relative my-4 border-t border-dashed border-white/15">
                    <span className="absolute -left-8 -top-2.5 size-5 rounded-full bg-surface-elevated" />
                    <span className="absolute -right-8 -top-2.5 size-5 rounded-full bg-surface-elevated" />
                </div>
                <div className="flex items-end justify-between">
                    <div>
                        <p className="text-xs text-muted">Tickets</p>
                        <p className="font-semibold">{booking.tickets}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-muted">Total paid</p>
                        <p className="font-display text-xl font-extrabold text-gold-gradient">{formatMoney(booking.total_price)}</p>
                    </div>
                </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button variant="secondary" className="flex-1" onClick={onClose}>
                    Keep browsing
                </Button>
                <Link
                    to="/bookings"
                    onClick={onClose}
                    className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-linear-to-b from-accent-300 to-accent-500 px-4 text-sm font-semibold text-[#1b1407] shadow-gold transition hover:brightness-110"
                >
                    View my bookings
                </Link>
            </div>
        </div>
    )
}