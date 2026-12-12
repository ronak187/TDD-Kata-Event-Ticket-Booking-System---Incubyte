import { useMemo, useState } from 'react'
import { CalendarX, SearchX, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { BookingDialog } from '@/features/booking/BookingDialog'
import { useAuth } from '@/features/auth/auth-context'
import { usePageTitle } from '@/lib/usePageTitle'
import { useNow } from '@/lib/useNow'
import { EventCard } from './components/EventCard'
import { EventCardSkeleton } from './components/EventCardSkeleton'
import { FilterBar } from './components/FilterBar'
import { SearchHero } from './components/SearchHero'
import { hasActiveFilters, sortEvents } from './filters'
import { useEventFilters } from './hooks/useEventFilters'
import { useEvents } from './hooks/useEvents'
import { useFilterDraft } from './hooks/useFilterDraft'

export function EventsPage() {
    usePageTitle('Events')
    const { user, isAdmin } = useAuth()
    const now = useNow()

    const { filters, sort, apply, setSort } = useEventFilters()
    const { draft, patch, clear, errors } = useFilterDraft(filters, apply)
    const query = useEvents(filters)
    const events = useMemo(() => sortEvents(query.data ?? [], sort), [query.data, sort])

    const [selected, setSelected] = useState<EventItem | null>(null)
    // Show the freshest copy of the event (seat counts refresh after every booking attempt).
    const liveSelected = selected ? (events.find((event) => event.id === selected.id) ?? selected) : null

    const filtering = hasActiveFilters(filters)
    const firstName = user?.name.split(' ')[0] ?? 'there'
    const refreshing = query.isFetching && !query.isLoading

    return (
        <div className="space-y-8">
            <SearchHero
                firstName={firstName}
                value={draft.name}
                onChange={(name) => patch({ name })}
                searching={refreshing}
            />

            <FilterBar
                draft={draft}
                applied={filters}
                errors={errors}
                sort={sort}
                onChange={patch}
                onSortChange={setSort}
                onClear={clear}
            />

            <section aria-label="Events" aria-busy={query.isLoading}>
                {query.isLoading ? (
                    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                        {Array.from({ length: 6 }, (_, index) => (
                            <EventCardSkeleton key={index} />
                        ))}
                    </div>
                ) : query.isError ? (
                    <EmptyState
                        icon={TriangleAlert}
                        title="We couldn't load events"
                        description={query.error.message}
                        action={<Button onClick={() => query.refetch()}>Try again</Button>}
                    />
                ) : events.length === 0 ? (
                    filtering ? (
                        <EmptyState
                            icon={SearchX}
                            title="No events match your filters"
                            description="Try a different search, widen the dates or price range, or clear everything."
                            action={<Button onClick={clear}>Clear all filters</Button>}
                        />
                    ) : (
                        <EmptyState
                            icon={CalendarX}
                            title="No upcoming events yet"
                            description="Check back soon. New events are added regularly."
                            action={
                                isAdmin ? (
                                    <Link to="/admin/events" className="font-semibold text-accent-400 hover:underline">
                                        Add the first event
                                    </Link>
                                ) : undefined
                            }
                        />
                    )
                ) : (
                    <>
                        <p className="mb-4 text-sm text-muted" aria-live="polite">
                            {events.length} {events.length === 1 ? 'event' : 'events'}
                            {filtering ? ' match your filters' : ' coming up'}
                        </p>
                        <div
                            className={`grid gap-6 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${refreshing ? 'opacity-60' : ''}`}
                        >
                            {events.map((event, index) => (
                                <EventCard key={event.id} event={event} now={now} index={index} onBook={setSelected} />
                            ))}
                        </div>
                    </>
                )}
            </section>

            <BookingDialog event={liveSelected} onClose={() => setSelected(null)} />
        </div>
    )
}