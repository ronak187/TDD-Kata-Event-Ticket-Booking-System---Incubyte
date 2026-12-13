import { CalendarDays, MapPin, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import type { EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { FormAlert } from '@/components/ui/FormAlert'
import { formatDateTime } from '@/lib/format'
import { useDeleteEvent } from '../hooks/useEventMutations'

interface DeleteEventDialogProps {
    event: EventItem | null
    onClose: () => void
}

export function DeleteEventDialog({ event, onClose }: DeleteEventDialogProps) {
    return (
        <Dialog
            open={event !== null}
            onOpenChange={(open) => !open && onClose()}
            title="Delete this event?"
            description="This permanently removes the event from Eventide."
        >
            {event && <DeleteForm key={event.id} event={event} onClose={onClose} />}
        </Dialog>
    )
}

function DeleteForm({ event, onClose }: { event: EventItem; onClose: () => void }) {
    const mutation = useDeleteEvent()

    return (
        <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-black/20 p-4">
                <p className="font-display text-lg font-bold">{event.name}</p>
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted/80">{event.code}</p>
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

            <div className="flex gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                <p className="text-foreground/90">
                    This can't be undone. Events that already have bookings can't be deleted, so customers' booking history
                    stays intact.
                </p>
            </div>

            <FormAlert message={mutation.error?.message ?? null} />

            <div className="flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={onClose} disabled={mutation.isPending}>
                    Keep event
                </Button>
                <Button
                    variant="danger"
                    size="lg"
                    className="flex-[1.4]"
                    loading={mutation.isPending}
                    onClick={() =>
                        mutation.mutate(event.id, {
                            onSuccess: () => {
                                toast.success('Event deleted', { description: event.name })
                                onClose()
                            },
                        })
                    }
                >
                    Delete event
                </Button>
            </div>
        </div>
    )
}