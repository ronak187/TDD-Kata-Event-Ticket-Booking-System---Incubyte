import { CalendarDays, Ban, MapPin, Ticket } from 'lucide-react'
import type { EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { getCover } from '@/lib/coverArt'
import { getEventStatus } from '@/lib/eventStatus'
import { formatDateBadge, formatDateTime, formatMoney, formatRelativeTime } from '@/lib/format'
import { SeatsIndicator } from './SeatsIndicator'

interface EventCardProps {
    event: EventItem
    now: Date
    index: number
    onBook: (event: EventItem) => void
}

const DISABLED_REASON = {
    sold_out: 'No seats are left for this event',
    started: 'Booking is closed because this event has already started',
} as const

export function EventCard({ event, now, index, onBook }: EventCardProps) {
    const status = getEventStatus(event, now)
    const cover = getCover(event)
    const Icon = cover.icon
    const badge = formatDateBadge(event.starts_at)
    const canBook = status === 'available'

    return (
        <article
            style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
            className="group glass flex animate-fade-up flex-col overflow-hidden rounded-card transition duration-300 hover:-translate-y-1 hover:border-accent-500/40 hover:shadow-pop"
        >
            <div className="relative h-40 overflow-hidden" style={{ background: cover.background }}>
                <Icon
                    aria-hidden
                    className="absolute -bottom-6 -right-4 size-36 -rotate-12 opacity-[0.14] transition duration-500 group-hover:scale-110"
                    style={{ color: cover.accent }}
                />
                <div className="absolute inset-0 opacity-[0.07] [background-image:repeating-linear-gradient(135deg,white_0_1px,transparent_1px_14px)]" />
                <div className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/50 to-transparent" />

                <span
                    className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/35 px-3 py-1 text-xs font-semibold capitalize backdrop-blur"
                    style={{ color: cover.accent }}
                >
                    {event.category}
                </span>
                <div className="absolute right-4 top-4 grid min-w-12 place-items-center rounded-xl border border-white/15 bg-black/40 px-2.5 py-1.5 backdrop-blur">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-accent-300">{badge.month}</span>
                    <span className="font-display text-xl font-extrabold leading-none">{badge.day}</span>
                </div>
            </div>

            <div className="flex flex-1 flex-col gap-4 p-5">
                <div>
                    <h3 className="line-clamp-2 text-lg font-bold leading-snug">{event.name}</h3>
                    <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted/80">{event.code}</p>
                </div>

                <ul className="space-y-1.5 text-sm text-muted">
                    <li className="flex items-center gap-2">
                        <MapPin className="size-4 shrink-0 text-accent-400" aria-hidden />
                        <span className="truncate">{event.venue}</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CalendarDays className="mt-0.5 size-4 shrink-0 text-accent-400" aria-hidden />
                        <span>
                            {formatDateTime(event.starts_at)}
                            <span className="text-muted/70"> · {formatRelativeTime(event.starts_at, now)}</span>
                        </span>
                    </li>
                </ul>

                <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                    <div>
                        <p className="text-xs text-muted">Price</p>
                        <p className="font-display text-xl font-extrabold text-gold-gradient">
                            {event.price === 0 ? 'Free' : formatMoney(event.price)}
                        </p>
                    </div>
                    <SeatsIndicator status={status} seats={event.seats_available} />
                </div>

                <span title={canBook ? undefined : DISABLED_REASON[status === 'sold_out' ? 'sold_out' : 'started']} className="block">
                    <Button
                        variant={canBook ? 'primary' : 'secondary'}
                        size="lg"
                        className="w-full disabled:pointer-events-none"
                        disabled={!canBook}
                        onClick={() => onBook(event)}
                    >
                        {canBook ? <Ticket className="size-4" aria-hidden /> : <Ban className="size-4" aria-hidden />}
                        {status === 'available' ? 'Book now' : status === 'sold_out' ? 'Sold out' : 'Event started'}
                    </Button>
                </span>
            </div>
        </article>
    )
}