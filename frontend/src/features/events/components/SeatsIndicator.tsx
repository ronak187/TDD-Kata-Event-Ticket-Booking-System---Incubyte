import { cn } from '@/lib/cn'
import { isLowOnSeats, type EventStatus } from '@/lib/eventStatus'

export function SeatsIndicator({ status, seats }: { status: EventStatus; seats: number }) {
    const low = status === 'available' && isLowOnSeats(seats)
    const view =
        status === 'started'
            ? { text: 'Started', tone: 'text-muted', dot: 'bg-muted' }
            : status === 'sold_out'
                ? { text: 'Sold out', tone: 'text-danger', dot: 'bg-danger' }
                : low
                    ? { text: `Only ${seats} left`, tone: 'text-warning', dot: 'bg-warning' }
                    : { text: `${seats} seats left`, tone: 'text-success', dot: 'bg-success' }

    return (
        <p className={cn('flex items-center gap-2 text-sm font-medium', view.tone)}>
            <span className={cn('size-2 rounded-full', view.dot, low && 'animate-pulse')} aria-hidden />
            {view.text}
        </p>
    )
}