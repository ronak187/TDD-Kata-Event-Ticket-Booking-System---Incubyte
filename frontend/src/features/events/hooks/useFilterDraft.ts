import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { EMPTY_FILTERS, filtersKey, normalizeFilters, validateFilters, type EventFilters } from '../filters'

export function useFilterDraft(applied: EventFilters, apply: (filters: EventFilters) => void) {
    const [draft, setDraft] = useState(applied)
    const errors = useMemo(() => validateFilters(draft), [draft])
    const debounced = useDebouncedValue(draft, 350)
    const lastApplied = useRef(filtersKey(applied))

    // Push settled, valid values to the URL.
    useEffect(() => {
        const key = filtersKey(debounced)
        if (key === lastApplied.current) return
        if (Object.keys(validateFilters(debounced)).length > 0) return
        lastApplied.current = key
        apply(normalizeFilters(debounced))
    }, [debounced, apply])

    // The URL changed from outside (back button, a removed chip): pull it into the inputs.
    useEffect(() => {
        const key = filtersKey(applied)
        if (key !== lastApplied.current) {
            lastApplied.current = key
            setDraft(applied)
        }
    }, [applied])

    const patch = useCallback((changes: Partial<EventFilters>) => setDraft((current) => ({ ...current, ...changes })), [])
    const clear = useCallback(() => setDraft(EMPTY_FILTERS), [])

    return { draft, patch, clear, errors }
}