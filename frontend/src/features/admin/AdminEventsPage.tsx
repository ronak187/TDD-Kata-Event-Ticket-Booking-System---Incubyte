import { useMemo, useState } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import { CalendarX, Plus, Search, SearchX, TriangleAlert } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import type { EventItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/cn'
import { useNow } from '@/lib/useNow'
import { usePageTitle } from '@/lib/usePageTitle'
import { AddSeatsDialog } from './components/AddSeatsDialog'
import { AdminOverview } from './components/analytics/AdminOverview'
import { DeleteEventDialog } from './components/DeleteEventDialog'
import { EventFormDrawer, type EventFormState } from './components/EventFormDrawer'
import { EventsTable } from './components/EventsTable'
import { EventsTableSkeleton } from './components/EventsTableSkeleton'
import { useAdminEvents } from './hooks/useAdminEvents'

type View = 'overview' | 'events'
const VIEWS: { key: View; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'events', label: 'Events' },
]

export function AdminEventsPage() {
    usePageTitle('Admin')
    const now = useNow()
    const query = useAdminEvents()
    const events = useMemo(
        () => [...(query.data ?? [])].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)),
        [query.data],
    )

    // The tab lives in the URL, so a refresh or a shared link keeps the same view.
    const [params, setParams] = useSearchParams()
    const view: View = params.get('view') === 'events' ? 'events' : 'overview'
    const setView = (next: View) => setParams(next === 'overview' ? {} : { view: next }, { replace: true })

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
    const openAddSeatsById = (id: number) => {
        const event = events.find((item) => item.id === id)
        if (event) openAddSeats(event)
    }

    return (
        <div className="space-y-8">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold sm:text-4xl">
                        Admin <span className="text-gold-gradient">dashboard</span>
                    </h1>
                    <p className="mt-2 text-muted">Track performance, then create and manage events.</p>
                </div>
                <Button size="lg" onClick={() => setFormState({ mode: 'create' })}>
                    <Plus className="size-4" aria-hidden />
                    New event
                </Button>
            </header>

            <Tabs.Root value={view} onValueChange={(value) => setView(value as View)}>
                <Tabs.List aria-label="Admin sections" className="glass inline-flex gap-1 rounded-2xl p-1.5">
                    {VIEWS.map(({ key, label }) => (
                        <Tabs.Trigger
                            key={key}
                            value={key}
                            className={cn(
                                'rounded-xl px-5 py-2 text-sm font-semibold text-muted transition',
                                'hover:text-foreground data-[state=active]:bg-white/10 data-[state=active]:text-foreground',
                            )}
                        >
                            {label}
                        </Tabs.Trigger>
                    ))}
                </Tabs.List>

                <Tabs.Content value="overview" className="mt-6 outline-none">
                    <AdminOverview onAddSeats={openAddSeatsById} />
                </Tabs.Content>

                <Tabs.Content value="events" className="mt-6 space-y-6 outline-none">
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
                </Tabs.Content>
            </Tabs.Root>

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