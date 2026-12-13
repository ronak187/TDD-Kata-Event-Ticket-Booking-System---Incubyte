import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import type { EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { FormAlert } from '@/components/ui/FormAlert'
import { TextField } from '@/components/ui/TextField'
import { MAX_SEATS } from '../eventForm'
import { useAddSeats } from '../hooks/useEventMutations'

interface AddSeatsDialogProps {
    event: EventItem | null
    onClose: () => void
}

export function AddSeatsDialog({ event, onClose }: AddSeatsDialogProps) {
    return (
        <Dialog
            open={event !== null}
            onOpenChange={(open) => !open && onClose()}
            title="Add seats"
            description={event ? `Increase capacity for ${event.name}.` : ''}
        >
            {event && <AddSeatsForm key={event.id} event={event} onClose={onClose} />}
        </Dialog>
    )
}

function AddSeatsForm({ event, onClose }: { event: EventItem; onClose: () => void }) {
    const [value, setValue] = useState('')
    const [touched, setTouched] = useState(false)
    const mutation = useAddSeats()

    const trimmed = value.trim()
    const seats = /^\d+$/.test(trimmed) ? Number(trimmed) : NaN
    const valid = Number.isInteger(seats) && seats >= 1 && seats <= MAX_SEATS
    const error = !touched || valid ? undefined : `Enter a whole number from 1 to ${MAX_SEATS.toLocaleString()}`

    function submit(submitEvent: FormEvent) {
        submitEvent.preventDefault()
        setTouched(true)
        if (!valid) return
        mutation.mutate(
            { id: event.id, seats },
            {
                onSuccess: () => {
                    toast.success('Seats added', { description: `${seats.toLocaleString()} seat${seats === 1 ? '' : 's'} added to ${event.name}.` })
                    onClose()
                },
            },
        )
    }

    return (
        <form onSubmit={submit} noValidate className="space-y-6">
            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-border bg-black/20 p-4 text-sm">
                <div>
                    <p className="text-xs text-muted">Seats now</p>
                    <p className="font-display text-2xl font-extrabold">{event.seats_available.toLocaleString()}</p>
                </div>
                <div>
                    <p className="text-xs text-muted">After adding</p>
                    <p className="font-display text-2xl font-extrabold text-gold-gradient">
                        {(event.seats_available + (valid ? seats : 0)).toLocaleString()}
                    </p>
                </div>
            </div>

            <TextField
                label="Seats to add"
                inputMode="numeric"
                placeholder="50"
                autoFocus
                autoComplete="off"
                value={value}
                error={error}
                onChange={(changeEvent) => setValue(changeEvent.target.value)}
                onBlur={() => setTouched(true)}
            />

            <FormAlert message={mutation.error?.message ?? null} />

            <div className="flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={onClose} disabled={mutation.isPending}>
                    Cancel
                </Button>
                <Button type="submit" size="lg" className="flex-[1.4]" loading={mutation.isPending}>
                    Add seats
                </Button>
            </div>
        </form>
    )
}