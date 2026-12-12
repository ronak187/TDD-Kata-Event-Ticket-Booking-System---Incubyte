import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
    filtersFromParams, filtersToParams, sortFromParams,
    type EventFilters, type SortKey,
} from '../filters'

export function useEventFilters() {
    const [params, setParams] = useSearchParams()
    const filters = useMemo(() => filtersFromParams(params), [params])
    const sort = useMemo(() => sortFromParams(params), [params])

    const apply = useCallback(
        (next: EventFilters) =>
            setParams((current) => filtersToParams(next, sortFromParams(current)), { replace: true }),
        [setParams],
    )

    const setSort = useCallback(
        (next: SortKey) =>
            setParams((current) => filtersToParams(filtersFromParams(current), next), { replace: true }),
        [setParams],
    )

    return { filters, sort, apply, setSort }
}