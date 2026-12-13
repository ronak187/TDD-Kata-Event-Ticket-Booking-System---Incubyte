import { Armchair, CalendarRange, Ban } from 'lucide-react'
import type { EventItem } from '@/api/types'

export function AdminStats({ events }: { events: EventItem[] }) {
    const seats = events.reduce((sum, event) => sum + event.seats_available, 0)
    const soldOut = events.filter((event) => event.seats_available === 0).length
    const stats = [
        { icon: CalendarRange, label: 'Upcoming events', value: events.length.toLocaleString() },
        { icon: Armchair, label: 'Seats still available', value: seats.toLocaleString() },
        { icon: Ban, label: 'Sold out', value: soldOut.toLocaleString() },
    ]
    return (
        <dl className="grid gap-4 sm:grid-cols-3">
            {stats.map(({ icon: Icon, label, value }) => (
                <div key={label} className="glass flex items-center gap-4 rounded-card p-5">
                    <span className="grid size-11 place-items-center rounded-xl border border-accent-500/30 bg-accent-500/10 text-accent-400">
                        <Icon className="size-5" aria-hidden />
                    </span>
                    <div>
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="font-display text-2xl font-extrabold">{value}</dd>
                    </div>
                </div>
            ))}
        </dl>
    )
}