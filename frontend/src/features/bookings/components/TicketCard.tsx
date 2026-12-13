import { CalendarDays, Clock, MapPin } from 'lucide-react'
import type { Booking } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { formatDateTime, formatMoney, formatRelativeTime } from '@/lib/format'
import { getBookingPhase, isCancellable, type BookingPhase } from '../bookingGroups'

const PHASE_BADGE: Record<BookingPhase, { label: string; className: string }> = {
    upcoming: { label: 'Confirmed', className: 'border-success/40 bg-success/10 text-success' },
    past: { label: 'Completed', className: 'border-border bg-white/5 text-muted' },
    cancelled: { label: 'Cancelled', className: 'border-danger/40 bg-danger/10 text-danger' },
}

const PHASE_ACCENT: Record<BookingPhase, string> = {
    upcoming: 'from-accent-300 to-accent-600',
    past: 'from-white/30 to-white/10',
    cancelled: 'from-danger/70 to-danger/20',
}

/** A decorative barcode, derived from the booking id so each ticket looks unique. */
function Barcode({ seed }: { seed: number }) {
    const bars = Array.from({ length: 26 }, (_, index) => 30 + (((seed + 7) * (index + 3) * 2654435761) >>> 0) % 70)
    return (
        <div aria-hidden className="flex h-8 items-end gap-[3px] opacity-70">
            {bars.map((height, index) => (
                <span key={index} style={{ height: `${height}%` }} className="w-[3px] rounded-full bg-foreground/60" />
            ))}
        </div>
    )
}

interface TicketCardProps {
    booking: Booking
    now: Date
    index: number
    onCancel: (booking: Booking) => void
}

export function TicketCard({ booking, now, index, onCancel }: TicketCardProps) {
    const phase = getBookingPhase(booking, now)
    const cancellable = isCancellable(booking, now)
    const badge = PHASE_BADGE[phase]
    const reference = `#${String(booking.id).padStart(5, '0')}`
    const startsSoon =
        phase === 'upcoming' && Date.parse(booking.event.starts_at) - now.getTime() < 24 * 60 * 60 * 1000

    return (
        <article
            style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
            aria-label={`${booking.event.name}, ${badge.label.toLowerCase()} booking ${reference}`}
            className={cn(
                'glass relative flex animate-fade-up flex-col overflow-hidden rounded-card transition duration-300 md:flex-row',
                phase === 'upcoming' && 'hover:border-accent-500/40',
                phase !== 'upcoming' && 'opacity-80',
            )}
        >
            <span
                aria-hidden
                className={cn('absolute inset-x-0 top-0 h-1 bg-linear-to-r md:inset-y-0 md:left-0 md:h-auto md:w-1 md:bg-linear-to-b', PHASE_ACCENT[phase])}
            />

            {/* Main section */}
            <div className="flex-1 space-y-4 p-5 pt-6 sm:p-6 md:pl-8 md:pt-6">
                <div className="flex flex-wrap items-center gap-2">
                    <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-semibold', badge.className)}>
                        {badge.label}
                    </span>
                    {startsSoon && (
                        <span className="rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 text-xs font-semibold text-warning">
                            Starting soon
                        </span>
                    )}
                    <span className="ml-auto text-[11px] font-semibold uppercase tracking-[0.2em] text-muted/80">
                        Booking {reference}
                    </span>
                </div>

                <div>
                    <h3 className={cn('text-xl font-bold leading-snug', phase === 'cancelled' && 'text-muted')}>
                        {booking.event.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted/70">
                        {booking.event.code}
                    </p>
                </div>

                <ul className="space-y-1.5 text-sm text-muted">
                    <li className="flex items-center gap-2">
                        <MapPin className="size-4 shrink-0 text-accent-400" aria-hidden />
                        {booking.event.venue}
                    </li>
                    <li className="flex items-start gap-2">
                        <CalendarDays className="mt-0.5 size-4 shrink-0 text-accent-400" aria-hidden />
                        <span>{formatDateTime(booking.event.starts_at)}</span>
                    </li>
                    {phase === 'upcoming' && (
                        <li className="flex items-center gap-2">
                            <Clock className="size-4 shrink-0 text-accent-400" aria-hidden />
                            <span>{formatRelativeTime(booking.event.starts_at, now)}</span>
                        </li>
                    )}
                </ul>
            </div>

            {/* Perforation */}
            <div className="relative self-stretch border-t border-dashed border-white/15 md:border-l md:border-t-0">
                <span aria-hidden className="absolute -left-2.5 -top-2.5 size-5 rounded-full bg-background" />
                <span
                    aria-hidden
                    className="absolute -right-2.5 -top-2.5 size-5 rounded-full bg-background md:-bottom-2.5 md:left-[-10px] md:right-auto md:top-auto"
                />
            </div>

            {/* Stub */}
            <div className="flex flex-col justify-between gap-5 p-5 sm:p-6 md:w-64 md:shrink-0">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm md:grid-cols-1">
                    <div>
                        <dt className="text-xs text-muted">Tickets</dt>
                        <dd className="font-semibold">{booking.tickets}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted">Total</dt>
                        <dd
                            className={cn(
                                'font-display text-xl font-extrabold',
                                phase === 'cancelled' ? 'text-muted line-through' : 'text-gold-gradient',
                            )}
                        >
                            {booking.total_price === 0 ? 'Free' : formatMoney(booking.total_price)}
                        </dd>
                    </div>
                    <div className="col-span-2 md:col-span-1">
                        <dt className="text-xs text-muted">{phase === 'cancelled' ? 'Cancelled on' : 'Booked on'}</dt>
                        <dd>{formatDateTime(phase === 'cancelled' && booking.cancelled_at ? booking.cancelled_at : booking.booked_at)}</dd>
                    </div>
                </dl>

                {cancellable ? (
                    <Button variant="danger" size="md" className="w-full" onClick={() => onCancel(booking)}>
                        Cancel booking
                    </Button>
                ) : phase === 'cancelled' ? (
                    <p className="text-xs text-muted">Your tickets were released back to the event.</p>
                ) : phase === 'past' ? (
                    <p className="text-xs text-muted">This event has started, so it can no longer be cancelled.</p>
                ) : null}

                {phase === 'upcoming' && <Barcode seed={booking.id} />}
            </div>
        </article>
    )
}