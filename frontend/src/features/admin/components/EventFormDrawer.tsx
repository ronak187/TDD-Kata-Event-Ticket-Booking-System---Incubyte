import { useMemo, useState } from 'react'
import { useForm, type UseFormSetError } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Armchair } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError } from '@/api/errors'
import type { EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { FormAlert } from '@/components/ui/FormAlert'
import { TextField } from '@/components/ui/TextField'
import { CATEGORIES } from '@/features/events/filters'
import { defaultStartValue } from '@/lib/datetime'
import { formatDateTime } from '@/lib/format'
import {
    buildCreateInput, buildUpdateChanges, createEventFormSchema, emptyFormValues, eventToFormValues,
    MAX_SEATS, type EventFormValues,
} from '../eventForm'
import { useCreateEvent, useUpdateEvent } from '../hooks/useEventMutations'

export type EventFormState = { mode: 'create' } | { mode: 'edit'; event: EventItem } | null

interface EventFormDrawerProps {
    state: EventFormState
    onClose: () => void
    onAddSeats: (event: EventItem) => void
}

export function EventFormDrawer({ state, onClose, onAddSeats }: EventFormDrawerProps) {
    if (!state) return null
    // Keyed so each open starts from a clean form.
    const key = state.mode === 'edit' ? `edit-${state.event.id}` : 'create'
    return <EventForm key={key} state={state} onClose={onClose} onAddSeats={onAddSeats} />
}

const FIELD_MAP: Record<string, keyof EventFormValues> = {
    code: 'code', name: 'name', venue: 'venue', category: 'category',
    starts_at: 'startsAt', ends_at: 'endsAt', price: 'price', seats_available: 'seats',
}

/** Puts backend errors on the right inputs; returns a message for the alert when none fit. */
function applyServerErrors(error: unknown, setError: UseFormSetError<EventFormValues>): string | null {
    if (!(error instanceof ApiError)) return 'Something went wrong. Please try again.'
    if (error.status === 409) {
        setError('code', { type: 'server', message: error.message }) // duplicate event code
        return null
    }
    let placed = false
    for (const [key, message] of Object.entries(error.fieldErrors)) {
        const field = FIELD_MAP[key]
        if (field) {
            setError(field, { type: 'server', message })
            placed = true
        }
    }
    if (!placed && error.status === 422 && /end time/i.test(error.message)) {
        setError('endsAt', { type: 'server', message: error.message })
        return null
    }
    return placed ? null : error.message
}

function EventForm({ state, onClose, onAddSeats }: { state: NonNullable<EventFormState>; onClose: () => void; onAddSeats: (event: EventItem) => void }) {
    const isEdit = state.mode === 'edit'
    const editing = state.mode === 'edit' ? state.event : null

    const initialValues = useMemo(
        () => (editing ? eventToFormValues(editing) : emptyFormValues(defaultStartValue())),
        [editing],
    )
    const schema = useMemo(
        () => createEventFormSchema({ mode: isEdit ? 'edit' : 'create', initialStart: initialValues.startsAt }),
        [isEdit, initialValues.startsAt],
    )

    const createEvent = useCreateEvent()
    const updateEvent = useUpdateEvent()
    const [formError, setFormError] = useState<string | null>(null)

    const {
        register, handleSubmit, setError,
        formState: { errors, isSubmitting, isDirty },
    } = useForm<EventFormValues>({ resolver: zodResolver(schema), defaultValues: initialValues })

    const onSubmit = handleSubmit(async (values) => {
        setFormError(null)
        try {
            if (editing) {
                await updateEvent.mutateAsync({ id: editing.id, changes: buildUpdateChanges(values, initialValues) })
                toast.success('Event updated', { description: values.name.trim() })
            } else {
                const created = await createEvent.mutateAsync(buildCreateInput(values))
                toast.success('Event created', { description: `${created.name} is now open for booking.` })
            }
            onClose()
        } catch (error) {
            setFormError(applyServerErrors(error, setError))
        }
    })

    return (
        <Drawer
            open
            onOpenChange={(open) => !open && !isSubmitting && onClose()}
            title={isEdit ? 'Edit event' : 'New event'}
            description={isEdit ? 'Update the details below. Only changed fields are saved.' : 'Fill in the details to publish a new event.'}
            footer={
                <>
                    <Button variant="secondary" className="flex-1" onClick={onClose} disabled={isSubmitting}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form="event-form"
                        size="lg"
                        className="flex-[1.6]"
                        loading={isSubmitting}
                        disabled={isEdit && !isDirty}
                    >
                        {isEdit ? 'Save changes' : 'Create event'}
                    </Button>
                </>
            }
        >
            <form id="event-form" onSubmit={onSubmit} noValidate className="space-y-5">
                <FormAlert message={formError} />

                <div className="grid gap-5 sm:grid-cols-2">
                    <TextField
                        label="Event code"
                        placeholder="e.g. ROCK-2027"
                        hint="Unique. Saved in capitals."
                        autoComplete="off"
                        className="[&_input]:uppercase"
                        error={errors.code?.message}
                        {...register('code')}
                    />
                    <div>
                        <TextField
                            label="Category"
                            placeholder="concert"
                            list="event-categories"
                            autoComplete="off"
                            error={errors.category?.message}
                            {...register('category')}
                        />
                        <datalist id="event-categories">
                            {CATEGORIES.map((category) => (
                                <option key={category} value={category} />
                            ))}
                        </datalist>
                    </div>
                </div>

                <TextField label="Event name" placeholder="Neon Skyline Live" error={errors.name?.message} {...register('name')} />
                <TextField label="Venue" placeholder="Skyline Arena" error={errors.venue?.message} {...register('venue')} />

                <div className="grid gap-5 sm:grid-cols-2">
                    <TextField
                        label="Starts"
                        type="datetime-local"
                        error={errors.startsAt?.message}
                        {...register('startsAt')}
                    />
                    <TextField
                        label="Ends (optional)"
                        type="datetime-local"
                        error={errors.endsAt?.message}
                        {...register('endsAt')}
                    />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                    <TextField
                        label="Ticket price"
                        inputMode="decimal"
                        placeholder="499.50"
                        hint="Enter 0 for a free event."
                        error={errors.price?.message}
                        {...register('price')}
                    />
                    {isEdit && editing ? (
                        <div>
                            <p className="mb-1.5 text-sm font-medium text-foreground/90">Seats available</p>
                            <div className="flex h-11 items-center justify-between rounded-xl border border-border bg-white/[0.03] px-3.5 text-sm">
                                <span className="font-semibold">{editing.seats_available}</span>
                                <button
                                    type="button"
                                    onClick={() => onAddSeats(editing)}
                                    className="inline-flex items-center gap-1.5 font-semibold text-accent-400 hover:underline"
                                >
                                    <Armchair className="size-4" aria-hidden /> Add seats
                                </button>
                            </div>
                            <p className="mt-1.5 text-xs text-muted">Seats change through bookings and "Add seats".</p>
                        </div>
                    ) : (
                        <TextField
                            label="Seats available"
                            inputMode="numeric"
                            placeholder="100"
                            hint={`Up to ${MAX_SEATS.toLocaleString()}.`}
                            error={errors.seats?.message}
                            {...register('seats')}
                        />
                    )}
                </div>

                {editing && (
                    <p className="text-xs text-muted">
                        Created {formatDateTime(editing.created_at)} · Last updated {formatDateTime(editing.updated_at)}
                    </p>
                )}
            </form>
        </Drawer>
    )
}