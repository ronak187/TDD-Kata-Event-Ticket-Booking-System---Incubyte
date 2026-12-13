import { useMemo, useState } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import { CalendarClock, History, TicketX, TriangleAlert } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import type { Booking } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/cn'
import { useNow } from '@/lib/useNow'
import { usePageTitle } from '@/lib/usePageTitle'
import { groupBookings, summarizeUpcoming, type BookingGroups } from './bookingGroups'
import { BookingStats } from './components/BookingStats'
import { CancelBookingDialog } from './components/CancelBookingDialog'
import { TicketCard } from './components/TicketCard'
import { TicketCardSkeleton } from './components/TicketCardSkeleton'
import { useMyBookings } from './hooks/useMyBookings'

type TabKey = keyof BookingGroups

const TABS: { key: TabKey; label: string }[] = [
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'past', label: 'Past' },
    { key: 'cancelled', label: 'Cancelled' },
]

const EMPTY: Record<TabKey, { icon: typeof CalendarClock; title: string; description: string }> = {
    upcoming: {
        icon: CalendarClock,
        title: 'No upcoming bookings',
        description: 'When you book an event, your ticket shows up here.',
    },
    past: {
        icon: History,
        title: 'No past bookings yet',
        description: 'Events you have booked will move here once they have started.',
    },
    cancelled: {
        icon: TicketX,
        title: 'Nothing cancelled',
        description: 'Bookings you cancel are kept here for your records.',
    },
}

const isTabKey = (value: string | null): value is TabKey => TABS.some((tab) => tab.key === value)

export function MyBookingsPage() {
    usePageTitle('My bookings')
    const now = useNow()
    const query = useMyBookings()

    // The tab lives in the URL, so a refresh or a shared link keeps the same view.
    const [params, setParams] = useSearchParams()
    const tab: TabKey = isTabKey(params.get('tab')) ? (params.get('tab') as TabKey) : 'upcoming'
    const setTab = (next: TabKey) => setParams(next === 'upcoming' ? {} : { tab: next }, { replace: true })

    const groups = useMemo(() => groupBookings(query.data ?? [], now), [query.data, now])
    const stats = useMemo(() => summarizeUpcoming(groups.upcoming), [groups.upcoming])

    const [target, setTarget] = useState<Booking | null>(null)
    // Always show the freshest copy, so the dialog reflects a failed attempt's re-read.
    const liveTarget = target ? (query.data?.find((booking) => booking.id === target.id) ?? target) : null

    const handleCancelled = (booking: Booking) =>
        toast.success('Booking cancelled', {
            description: `${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} for ${booking.event.name} went back on sale.`,
            action: { label: 'View', onClick: () => setTab('cancelled') },
        })

    const hasAny = (query.data?.length ?? 0) > 0

    return (
        <div className="space-y-8">
            <header>
                <h1 className="text-3xl font-extrabold sm:text-4xl">
                    My <span className="text-gold-gradient">bookings</span>
                </h1>
                <p className="mt-2 text-muted">Your tickets, all in one place.</p>
            </header>

            {hasAny && <BookingStats {...stats} />}

            <Tabs.Root value={tab} onValueChange={(value) => setTab(value as TabKey)}>
                <Tabs.List aria-label="Booking status" className="glass inline-flex gap-1 rounded-2xl p-1.5">
                    {TABS.map(({ key, label }) => (
                        <Tabs.Trigger
                            key={key}
                            value={key}
                            className={cn(
                                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-muted transition',
                                'hover:text-foreground data-[state=active]:bg-white/10 data-[state=active]:text-foreground',
                            )}
                        >
                            {label}
                            {!query.isLoading && (
                                <span
                                    className={cn(
                                        'grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold',
                                        tab === key ? 'bg-accent-500 text-[#1b1407]' : 'bg-white/10 text-muted',
                                    )}
                                >
                                    {groups[key].length}
                                </span>
                            )}
                        </Tabs.Trigger>
                    ))}
                </Tabs.List>

                {TABS.map(({ key }) => (
                    <Tabs.Content key={key} value={key} className="mt-6 outline-none">
                        {query.isLoading ? (
                            <div className="space-y-5" aria-busy>
                                {Array.from({ length: 3 }, (_, index) => (
                                    <TicketCardSkeleton key={index} />
                                ))}
                            </div>
                        ) : query.isError ? (
                            <EmptyState
                                icon={TriangleAlert}
                                title="We couldn't load your bookings"
                                description={query.error.message}
                                action={<Button onClick={() => query.refetch()}>Try again</Button>}
                            />
                        ) : groups[key].length === 0 ? (
                            <EmptyState
                                {...EMPTY[key]}
                                action={
                                    key === 'upcoming' ? (
                                        <Link
                                            to="/"
                                            className="inline-flex h-10 items-center rounded-xl bg-linear-to-b from-accent-300 to-accent-500 px-5 text-sm font-semibold text-[#1b1407] shadow-gold transition hover:brightness-110"
                                        >
                                            Browse events
                                        </Link>
                                    ) : undefined
                                }
                            />
                        ) : (
                            <div className="space-y-5">
                                {groups[key].map((booking, index) => (
                                    <TicketCard key={booking.id} booking={booking} now={now} index={index} onCancel={setTarget} />
                                ))}
                            </div>
                        )}
                    </Tabs.Content>
                ))}
            </Tabs.Root>

            <CancelBookingDialog booking={liveTarget} onClose={() => setTarget(null)} onCancelled={handleCancelled} />
        </div>
    )
}