import type { EventItem, EventSearchParams } from '@/api/types'

export type SortKey = 'soonest' | 'price_asc' | 'price_desc'

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
    { value: 'soonest', label: 'Soonest first' },
    { value: 'price_asc', label: 'Price: low to high' },
    { value: 'price_desc', label: 'Price: high to low' },
]

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const

/** Kept as strings because they come straight from inputs and the URL. */
export interface EventFilters {
    name: string
    venue: string
    category: string
    dateFrom: string
    dateTo: string
    minPrice: string
    maxPrice: string
}

export const EMPTY_FILTERS: EventFilters = {
    name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '',
}

const isSortKey = (value: string | null): value is SortKey => SORT_OPTIONS.some((option) => option.value === value)

export function normalizeFilters(filters: EventFilters): EventFilters {
    const entries = Object.entries(filters).map(([key, value]) => [key, value.trim()])
    return Object.fromEntries(entries) as unknown as EventFilters
}

/** Stable text form, so "same filters" can be compared cheaply. */
export const filtersKey = (filters: EventFilters): string => JSON.stringify(normalizeFilters(filters))

export function hasActiveFilters(filters: EventFilters): boolean {
    return Object.values(normalizeFilters(filters)).some(Boolean)
}

export function filtersFromParams(params: URLSearchParams): EventFilters {
    return {
        name: params.get('name') ?? '',
        venue: params.get('venue') ?? '',
        category: params.get('category') ?? '',
        dateFrom: params.get('from') ?? '',
        dateTo: params.get('to') ?? '',
        minPrice: params.get('min') ?? '',
        maxPrice: params.get('max') ?? '',
    }
}

export function sortFromParams(params: URLSearchParams): SortKey {
    const value = params.get('sort')
    return isSortKey(value) ? value : 'soonest'
}

export function filtersToParams(filters: EventFilters, sort: SortKey): URLSearchParams {
    const f = normalizeFilters(filters)
    const params = new URLSearchParams()
    const set = (key: string, value: string) => value && params.set(key, value)
    set('name', f.name)
    set('venue', f.venue)
    set('category', f.category)
    set('from', f.dateFrom)
    set('to', f.dateTo)
    set('min', f.minPrice)
    set('max', f.maxPrice)
    if (sort !== 'soonest') params.set('sort', sort)
    return params
}

/** Converts the form values into the backend's query parameters (empty ones are left out). */
export function toSearchParams(filters: EventFilters): EventSearchParams {
    const f = normalizeFilters(filters)
    const params: EventSearchParams = {}
    if (f.name) params.name = f.name
    if (f.venue) params.venue = f.venue
    if (f.category) params.category = f.category
    if (f.dateFrom) params.date_from = f.dateFrom
    if (f.dateTo) params.date_to = f.dateTo
    if (f.minPrice !== '' && !Number.isNaN(Number(f.minPrice))) params.min_price = Number(f.minPrice)
    if (f.maxPrice !== '' && !Number.isNaN(Number(f.maxPrice))) params.max_price = Number(f.maxPrice)
    return params
}

export interface FilterErrors {
    dates?: string
    prices?: string
}

/** Same rules as the backend, checked before a request is made. */
export function validateFilters(filters: EventFilters): FilterErrors {
    const f = normalizeFilters(filters)
    const errors: FilterErrors = {}
    if (f.dateFrom && f.dateTo && f.dateFrom > f.dateTo) errors.dates = 'Start date must not be after the end date'
    const min = f.minPrice === '' ? null : Number(f.minPrice)
    const max = f.maxPrice === '' ? null : Number(f.maxPrice)
    if ((min !== null && min < 0) || (max !== null && max < 0)) errors.prices = 'Prices cannot be negative'
    else if (min !== null && max !== null && min > max) errors.prices = 'Minimum price must not exceed the maximum'
    return errors
}

export function sortEvents(events: EventItem[], sort: SortKey): EventItem[] {
    const byDate = (a: EventItem, b: EventItem) => Date.parse(a.starts_at) - Date.parse(b.starts_at)
    const sorted = [...events]
    if (sort === 'price_asc') return sorted.sort((a, b) => a.price - b.price || byDate(a, b))
    if (sort === 'price_desc') return sorted.sort((a, b) => b.price - a.price || byDate(a, b))
    return sorted.sort(byDate)
}