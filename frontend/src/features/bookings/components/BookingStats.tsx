import { CalendarCheck, Ticket, Wallet } from 'lucide-react'
import { formatMoney } from '@/lib/format'

interface BookingStatsProps {
    events: number
    tickets: number
    value: number
}

export function BookingStats({ events, tickets, value }: BookingStatsProps) {
    const stats = [
        { icon: CalendarCheck, label: 'Upcoming events', value: String(events) },
        { icon: Ticket, label: 'Tickets in hand', value: String(tickets) },
        { icon: Wallet, label: 'Upcoming total', value: value === 0 ? '—' : formatMoney(value) },
    ]
    return (
        <dl className="grid gap-4 sm:grid-cols-3">
            {stats.map(({ icon: Icon, label, value: text }) => (
                <div key={label} className="glass flex items-center gap-4 rounded-card p-5">
                    <span className="grid size-11 place-items-center rounded-xl border border-accent-500/30 bg-accent-500/10 text-accent-400">
                        <Icon className="size-5" aria-hidden />
                    </span>
                    <div>
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="font-display text-2xl font-extrabold">{text}</dd>
                    </div>
                </div>
            ))}
        </dl>
    )
}