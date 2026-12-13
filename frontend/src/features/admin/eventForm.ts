import { z } from 'zod'
import type { EventInput, EventItem, EventUpdateInput } from '@/api/types'
import { fromLocalInputValue, toLocalInputValue } from '@/lib/datetime'

/** Every field is a string because it comes straight from an input. */
export interface EventFormValues {
    code: string
    name: string
    venue: string
    category: string
    startsAt: string
    endsAt: string
    price: string
    seats: string
}

export const MAX_PRICE = 99_999_999.99 // the backend stores up to 10 digits with 2 decimals
export const MAX_SEATS = 1_000_000

const text = (label: string, max: number) =>
    z.string().trim().min(1, `${label} is required`).max(max, `${label} must be ${max} characters or fewer`)

const toMs = (value: string) => new Date(value).getTime()

interface SchemaOptions {
    mode: 'create' | 'edit'
    /** In edit mode, the start the event already has (so an unchanged past start is not rejected). */
    initialStart?: string
}

/** Mirrors the backend's rules so most mistakes are caught before a request is sent. */
export function createEventFormSchema({ mode, initialStart }: SchemaOptions) {
    return z
        .object({
            code: text('Code', 50).regex(/^[A-Za-z0-9_-]+$/, 'Use letters, numbers, hyphens and underscores only'),
            name: text('Name', 200),
            venue: text('Venue', 200),
            category: text('Category', 50),
            startsAt: z.string().min(1, 'Start date and time is required'),
            endsAt: z.string(),
            price: z
                .string()
                .trim()
                .min(1, 'Price is required')
                .regex(/^\d+(\.\d{1,2})?$/, 'Enter a price like 499 or 499.50 (up to 2 decimals)')
                .refine((value) => Number(value) <= MAX_PRICE, 'Price is too large'),
            seats: z.string().trim(),
        })
        .superRefine((values, ctx) => {
            const issue = (path: keyof EventFormValues, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })

            const start = toMs(values.startsAt)
            if (values.startsAt && Number.isNaN(start)) {
                issue('startsAt', 'Enter a valid date and time')
            } else if (values.startsAt) {
                const startChanged = mode === 'create' || values.startsAt !== initialStart
                if (startChanged && start <= Date.now()) issue('startsAt', 'Start must be in the future')
            }

            if (values.endsAt) {
                const end = toMs(values.endsAt)
                if (Number.isNaN(end)) issue('endsAt', 'Enter a valid date and time')
                else if (!Number.isNaN(start) && end <= start) issue('endsAt', 'End must be after the start')
            }

            if (mode === 'create') {
                if (!/^\d+$/.test(values.seats)) issue('seats', 'Enter a whole number of seats (0 or more)')
                else if (Number(values.seats) > MAX_SEATS) issue('seats', `Seats cannot exceed ${MAX_SEATS.toLocaleString()}`)
            }
        })
}

export function emptyFormValues(defaultStart: string): EventFormValues {
    return { code: '', name: '', venue: '', category: '', startsAt: defaultStart, endsAt: '', price: '', seats: '' }
}

export function eventToFormValues(event: EventItem): EventFormValues {
    return {
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        startsAt: toLocalInputValue(event.starts_at),
        endsAt: event.ends_at ? toLocalInputValue(event.ends_at) : '',
        price: String(event.price),
        seats: String(event.seats_available),
    }
}

export function buildCreateInput(values: EventFormValues): EventInput {
    return {
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        venue: values.venue.trim(),
        category: values.category.trim().toLowerCase(),
        starts_at: fromLocalInputValue(values.startsAt),
        ...(values.endsAt ? { ends_at: fromLocalInputValue(values.endsAt) } : {}),
        price: Number(values.price),
        seats_available: Number(values.seats),
    }
}

/** Only fields that actually changed are sent. Seats are never part of an update. */
export function buildUpdateChanges(values: EventFormValues, initial: EventFormValues): EventUpdateInput {
    const changes: EventUpdateInput = {}
    const code = values.code.trim().toUpperCase()
    if (code !== initial.code.toUpperCase()) changes.code = code
    if (values.name.trim() !== initial.name) changes.name = values.name.trim()
    if (values.venue.trim() !== initial.venue) changes.venue = values.venue.trim()
    const category = values.category.trim().toLowerCase()
    if (category !== initial.category.toLowerCase()) changes.category = category
    if (values.startsAt !== initial.startsAt) changes.starts_at = fromLocalInputValue(values.startsAt)
    if (values.endsAt !== initial.endsAt) changes.ends_at = values.endsAt ? fromLocalInputValue(values.endsAt) : null
    if (Number(values.price) !== Number(initial.price)) changes.price = Number(values.price)
    return changes
}