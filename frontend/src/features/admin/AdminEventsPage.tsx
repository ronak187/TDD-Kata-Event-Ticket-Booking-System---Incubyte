import { useMemo, useState } from 'react'
import { CalendarX, Plus, Search, SearchX, TriangleAlert } from 'lucide-react'
import type { EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { useNow } from '@/lib/useNow'
import { usePageTitle } from '@/lib/usePageTitle'
import { AddSeatsDialog } from './components/AddSeatsDialog'
import { AdminStats } from './components/AdminStats'
import { DeleteEventDialog } from './components/DeleteEventDialog'
import { EventFormDrawer, type EventFormState } from './components/EventFormDrawer'
import { EventsTable } from './components/EventsTable'
import { EventsTableSkeleton } from './components/EventsTableSkeleton'
import { useAdminEvents } from './hooks/useAdminEvents'

export function AdminEventsPage() {
    usePageTitle('Manage events')
    const now = useNow()
    const query = useAdminEvents()
    const events = useMemo(
        () => [...(query.data ?? [])].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)),
        [query.data],
    )

    const [search, setSearch] = useState('')
    const visible = useMemo(() => {
        const term = search.trim().toLowerCase()
        if (!term) return events
        return events.filter((event) =>
            [event.name, event.code, event.venue, event.category].some((field) => field.toLowerCase().includes(term)),
        )
    }, [events, search])

    const [formState, setFormState] = useState<EventFormState>(null)
    const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null)

    // Dialogs show the freshest copy, so seat counts update right after a change.
    const fresh = (event: EventItem | null) => (event ? (events.find((item) => item.id === event.id) ?? event) : null)

    const openAddSeats = (event: EventItem) => {
        setFormState(null) // the seats dialog replaces the edit drawer
        setSeatsTarget(event)
    }

    return (
        <div className="space-y-8">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold sm:text-4xl">
                        Manage <span className="text-gold-gradient">events</span>
                    </h1>
                    <p className="mt-2 text-muted">Create events, adjust details and capacity, or remove them.</p>
                </div>
                <Button size="lg" onClick={() => setFormState({ mode: 'create' })}>
                    <Plus className="size-4" aria-hidden />
                    New event
                </Button>
            </header>

            {!query.isLoading && !query.isError && events.length > 0 && <AdminStats events={events} />}

            {events.length > 0 && (
                <div className="relative max-w-md">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
                    <Input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Filter by name, code, venue or category"
                        aria-label="Filter events"
                        className="pl-10"
                    />
                </div>
            )}

            <section aria-label="Events" aria-busy={query.isLoading}>
                {query.isLoading ? (
                    <EventsTableSkeleton />
                ) : query.isError ? (
                    <EmptyState
                        icon={TriangleAlert}
                        title="We couldn't load events"
                        description={query.error.message}
                        action={<Button onClick={() => query.refetch()}>Try again</Button>}
                    />
                ) : events.length === 0 ? (
                    <EmptyState
                        icon={CalendarX}
                        title="No upcoming events yet"
                        description="Create the first event and it will appear on the dashboard straight away."
                        action={<Button onClick={() => setFormState({ mode: 'create' })}>Create an event</Button>}
                    />
                ) : visible.length === 0 ? (
                    <EmptyState
                        icon={SearchX}
                        title="No events match your filter"
                        description="Try a different name, code, venue or category."
                        action={<Button variant="secondary" onClick={() => setSearch('')}>Clear filter</Button>}
                    />
                ) : (
                    <>
                        <EventsTable
                            events={visible}
                            now={now}
                            onEdit={(event) => setFormState({ mode: 'edit', event })}
                            onAddSeats={setSeatsTarget}
                            onDelete={setDeleteTarget}
                        />
                        <p className="mt-4 text-xs text-muted">
                            Showing upcoming events only. Events that have already started are not listed.
                        </p>
                    </>
                )}
            </section>

            <EventFormDrawer
                state={formState && formState.mode === 'edit' ? { mode: 'edit', event: fresh(formState.event)! } : formState}
                onClose={() => setFormState(null)}
                onAddSeats={openAddSeats}
            />
            <AddSeatsDialog event={fresh(seatsTarget)} onClose={() => setSeatsTarget(null)} />
            <DeleteEventDialog event={fresh(deleteTarget)} onClose={() => setDeleteTarget(null)} />
        </div>
    )
}