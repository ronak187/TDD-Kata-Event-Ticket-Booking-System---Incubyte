import { Armchair, Pencil, Trash2 } from 'lucide-react'
import type { EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { SeatsIndicator } from '@/features/events/components/SeatsIndicator'
import { getCover } from '@/lib/coverArt'
import { getEventStatus } from '@/lib/eventStatus'
import { formatDateTime, formatMoney, formatRelativeTime } from '@/lib/format'
import { EventActions, type EventActionHandlers } from './EventActions'

interface EventsTableProps extends EventActionHandlers {
    events: EventItem[]
    now: Date
}

function CategoryChip({ event }: { event: EventItem }) {
    return (
        <span
            className="inline-block rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-semibold capitalize"
            style={{ color: getCover(event).accent }}
        >
            {event.category}
        </span>
    )
}

const price = (event: EventItem) => (event.price === 0 ? 'Free' : formatMoney(event.price))

export function EventsTable({ events, now, ...handlers }: EventsTableProps) {
    return (
        <>
            {/* Desktop and tablet: a table */}
            <div className="glass hidden overflow-hidden rounded-card md:block">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <caption className="sr-only">Upcoming events</caption>
                        <thead className="border-b border-border text-xs uppercase tracking-wider text-muted">
                            <tr>
                                {['Event', 'Venue', 'Category', 'Starts', 'Price', 'Seats'].map((heading) => (
                                    <th key={heading} scope="col" className="px-5 py-3.5 font-semibold">
                                        {heading}
                                    </th>
                                ))}
                                <th scope="col" className="px-5 py-3.5 text-right font-semibold">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {events.map((event) => (
                                <tr key={event.id} className="transition hover:bg-white/[0.03]">
                                    <td className="px-5 py-4">
                                        <p className="font-semibold">{event.name}</p>
                                        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted/80">{event.code}</p>
                                    </td>
                                    <td className="px-5 py-4 text-muted">{event.venue}</td>
                                    <td className="px-5 py-4">
                                        <CategoryChip event={event} />
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-4">
                                        <p>{formatDateTime(event.starts_at)}</p>
                                        <p className="text-xs text-muted">{formatRelativeTime(event.starts_at, now)}</p>
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-4 font-semibold">{price(event)}</td>
                                    <td className="whitespace-nowrap px-5 py-4">
                                        <SeatsIndicator status={getEventStatus(event, now)} seats={event.seats_available} />
                                    </td>
                                    <td className="px-5 py-4">
                                        <EventActions event={event} {...handlers} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Phones: cards */}
            <ul className="space-y-4 md:hidden">
                {events.map((event) => (
                    <li key={event.id} className="glass space-y-4 rounded-card p-5">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="font-semibold leading-snug">{event.name}</p>
                                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted/80">{event.code}</p>
                            </div>
                            <CategoryChip event={event} />
                        </div>
                        <dl className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <dt className="text-xs text-muted">Venue</dt>
                                <dd>{event.venue}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-muted">Price</dt>
                                <dd className="font-semibold">{price(event)}</dd>
                            </div>
                            <div className="col-span-2">
                                <dt className="text-xs text-muted">Starts</dt>
                                <dd>
                                    {formatDateTime(event.starts_at)}
                                    <span className="text-muted"> · {formatRelativeTime(event.starts_at, now)}</span>
                                </dd>
                            </div>
                            <div className="col-span-2">
                                <dt className="sr-only">Seats</dt>
                                <dd>
                                    <SeatsIndicator status={getEventStatus(event, now)} seats={event.seats_available} />
                                </dd>
                            </div>
                        </dl>
                        <div className="flex gap-2 border-t border-border pt-4">
                            <Button variant="secondary" size="sm" className="flex-1" onClick={() => handlers.onEdit(event)}>
                                <Pencil className="size-3.5" aria-hidden /> Edit
                            </Button>
                            <Button variant="secondary" size="sm" className="flex-1" onClick={() => handlers.onAddSeats(event)}>
                                <Armchair className="size-3.5" aria-hidden /> Seats
                            </Button>
                            <Button
                                variant="danger"
                                size="sm"
                                aria-label={`Delete ${event.name}`}
                                onClick={() => handlers.onDelete(event)}
                            >
                                <Trash2 className="size-3.5" aria-hidden />
                            </Button>
                        </div>
                    </li>
                ))}
            </ul>
        </>
    )
}