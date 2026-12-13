import { CalendarDays, MapPin, TriangleAlert } from 'lucide-react'
import type { Booking } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { FormAlert } from '@/components/ui/FormAlert'
import { formatDateTime, formatMoney } from '@/lib/format'
import { useNow } from '@/lib/useNow'
import { isCancellable } from '../bookingGroups'
import { useCancelBooking } from '../hooks/useCancelBooking'

interface CancelBookingDialogProps {
    booking: Booking | null
    onClose: () => void
    onCancelled: (booking: Booking) => void
}

export function CancelBookingDialog({ booking, onClose, onCancelled }: CancelBookingDialogProps) {
    return (
        <Dialog
            open={booking !== null}
            onOpenChange={(open) => !open && onClose()}
            title="Cancel this booking?"
            description="Please review the details before you confirm."
        >
            {/* Keyed by booking so an error from one attempt never leaks into the next. */}
            {booking && <CancelForm key={booking.id} booking={booking} onClose={onClose} onCancelled={onCancelled} />}
        </Dialog>
    )
}

function CancelForm({
    booking,
    onClose,
    onCancelled,
}: {
    booking: Booking
    onClose: () => void
    onCancelled: (booking: Booking) => void
}) {
    const now = useNow(10_000)
    const mutation = useCancelBooking()
    const cancellable = isCancellable(booking, now)

    // Explains why cancelling stopped being possible (the booking is re-read after a failed attempt).
    const blockedReason =
        booking.status === 'cancelled'
            ? 'This booking has already been cancelled.'
            : !cancellable
                ? 'This event has already started, so the booking can no longer be cancelled.'
                : null
    const message = blockedReason ?? mutation.error?.message ?? null
    const tickets = `${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'}`

    return (
        <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-black/20 p-4">
                <p className="font-display text-lg font-bold">{booking.event.name}</p>
                <ul className="mt-2 space-y-1 text-sm text-muted">
                    <li className="flex items-center gap-2">
                        <MapPin className="size-4 text-accent-400" aria-hidden />
                        {booking.event.venue}
                    </li>
                    <li className="flex items-center gap-2">
                        <CalendarDays className="size-4 text-accent-400" aria-hidden />
                        {formatDateTime(booking.event.starts_at)}
                    </li>
                </ul>
                <div className="mt-3 flex items-center justify-between border-t border-dashed border-white/15 pt-3 text-sm">
                    <span className="text-muted">{tickets}</span>
                    <span className="font-semibold">{booking.total_price === 0 ? 'Free' : formatMoney(booking.total_price)}</span>
                </div>
            </div>

            <div className="flex gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                <p className="text-foreground/90">
                    Your {tickets} will go back on sale straight away. This can't be undone, and booking again depends on
                    availability.
                </p>
            </div>

            <FormAlert message={message} />

            <div className="flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={onClose} disabled={mutation.isPending}>
                    Keep booking
                </Button>
                <Button
                    variant="danger"
                    size="lg"
                    className="flex-[1.4]"
                    disabled={!cancellable}
                    loading={mutation.isPending}
                    onClick={() =>
                        mutation.mutate(booking.id, {
                            onSuccess: (cancelled) => {
                                onCancelled(cancelled)
                                onClose()
                            },
                        })
                    }
                >
                    Yes, cancel booking
                </Button>
            </div>
        </div>
    )
}