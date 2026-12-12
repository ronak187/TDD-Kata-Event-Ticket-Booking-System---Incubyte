import { useState } from 'react'
import { MapPin, CalendarDays } from 'lucide-react'
import type { Booking, EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { FormAlert } from '@/components/ui/FormAlert'
import { getEventStatus } from '@/lib/eventStatus'
import { formatDateTime, formatMoney } from '@/lib/format'
import { BookingSuccess } from './BookingSuccess'
import { QuantityStepper } from './QuantityStepper'
import { useBookEvent } from './useBookEvent'

interface BookingDialogProps {
    event: EventItem | null
    onClose: () => void
}

export function BookingDialog({ event, onClose }: BookingDialogProps) {
    return (
        <Dialog
            open={event !== null}
            onOpenChange={(open) => !open && onClose()}
            title="Book tickets"
            description="Choose how many tickets you would like."
        >
            {/* Keyed by event so the form always starts fresh. */}
            {event && <BookingForm key={event.id} event={event} onClose={onClose} />}
        </Dialog>
    )
}

function BookingForm({ event, onClose }: { event: EventItem; onClose: () => void }) {
    const [tickets, setTickets] = useState(1)
    const [booking, setBooking] = useState<Booking | null>(null)
    const mutation = useBookEvent()

    if (booking) return <BookingSuccess booking={booking} onClose={onClose} />

    const status = getEventStatus(event, new Date())
    const max = Math.max(event.seats_available, 1)
    const count = Math.min(tickets, max) // seat counts can drop while the dialog is open
    const total = Math.round(event.price * count * 100) / 100
    const blocked = status !== 'available'

    const message =
        status === 'started'
            ? 'This event has already started, so booking is closed.'
            : status === 'sold_out'
                ? 'This event is sold out.'
                : (mutation.error?.message ?? null)

    return (
        <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-black/20 p-4">
                <p className="font-display text-lg font-bold">{event.name}</p>
                <ul className="mt-2 space-y-1 text-sm text-muted">
                    <li className="flex items-center gap-2">
                        <MapPin className="size-4 text-accent-400" aria-hidden />
                        {event.venue}
                    </li>
                    <li className="flex items-center gap-2">
                        <CalendarDays className="size-4 text-accent-400" aria-hidden />
                        {formatDateTime(event.starts_at)}
                    </li>
                </ul>
            </div>

            <div className="flex items-center justify-between gap-4">
                <div>
                    <p className="text-sm font-medium">Tickets</p>
                    <p className="text-xs text-muted">{event.seats_available} available</p>
                </div>
                <QuantityStepper value={count} max={max} onChange={setTickets} disabled={blocked || mutation.isPending} />
            </div>

            <div className="flex items-end justify-between border-t border-dashed border-white/15 pt-5">
                <p className="text-sm text-muted">
                    {count} × {event.price === 0 ? 'Free' : formatMoney(event.price)}
                </p>
                <div className="text-right">
                    <p className="text-xs text-muted">Total</p>
                    <p className="font-display text-3xl font-extrabold text-gold-gradient">
                        {total === 0 ? 'Free' : formatMoney(total)}
                    </p>
                </div>
            </div>

            <FormAlert message={message} />

            <div className="flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={onClose} disabled={mutation.isPending}>
                    Cancel
                </Button>
                <Button
                    size="lg"
                    className="flex-[2]"
                    disabled={blocked}
                    loading={mutation.isPending}
                    onClick={() =>
                        mutation.mutate({ eventId: event.id, tickets: count }, { onSuccess: setBooking })
                    }
                >
                    Confirm booking
                </Button>
            </div>
        </div>
    )
}