import { useState } from 'react'
import { Armchair, CalendarRange, Percent, RefreshCw, Ticket, TriangleAlert, Wallet, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatMoney, formatPercent, formatRelativeTime } from '@/lib/format'
import { useNow } from '@/lib/useNow'
import { useAdminStats } from '../../hooks/useAdminStats'
import { BookingsTrendChart } from './BookingsTrendChart'
import { CapacityWatch } from './CapacityWatch'
import { CategoryRevenueChart } from './CategoryRevenueChart'
import { KpiCard } from './KpiCard'
import { TopEventsChart } from './TopEventsChart'

const RANGES = [
    { value: 7, label: '7 days' },
    { value: 30, label: '30 days' },
    { value: 90, label: '90 days' },
]

export function AdminOverview({ onAddSeats }: { onAddSeats: (eventId: number) => void }) {
    const [days, setDays] = useState(30)
    const query = useAdminStats(days)
    const now = useNow(60_000)

    if (query.isLoading) return <OverviewSkeleton />

    if (query.isError || !query.data) {
        return (
            <EmptyState
                icon={TriangleAlert}
                title="We couldn't load the dashboard"
                description={query.error?.message ?? 'Something went wrong.'}
                action={<Button onClick={() => query.refetch()}>Try again</Button>}
            />
        )
    }

    const { totals, daily, top_events, revenue_by_category, upcoming_capacity, generated_at } = query.data

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted">Updated {formatRelativeTime(generated_at, now)}</p>
                <Button variant="ghost" size="sm" onClick={() => query.refetch()} loading={query.isFetching}>
                    {!query.isFetching && <RefreshCw className="size-3.5" aria-hidden />}
                    Refresh
                </Button>
            </div>

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <KpiCard icon={Wallet} label="Revenue" value={formatMoney(totals.revenue)} hint="From active bookings" />
                <KpiCard
                    icon={Ticket}
                    label="Tickets sold"
                    value={totals.tickets_sold.toLocaleString()}
                    hint={`${totals.confirmed_bookings.toLocaleString()} active bookings`}
                />
                <KpiCard
                    icon={Percent}
                    label="Cancellation rate"
                    value={formatPercent(totals.cancellation_rate)}
                    hint={`${totals.cancelled_bookings.toLocaleString()} cancelled bookings`}
                />
                <KpiCard
                    icon={CalendarRange}
                    label="Upcoming events"
                    value={totals.upcoming_events.toLocaleString()}
                    hint={totals.sold_out_events > 0 ? `${totals.sold_out_events} sold out` : 'None sold out'}
                />
                <KpiCard icon={Armchair} label="Seats available" value={totals.seats_available.toLocaleString()} hint="Across upcoming events" />
                <KpiCard
                    icon={Receipt}
                    label="Average booking"
                    value={totals.confirmed_bookings ? formatMoney(totals.revenue / totals.confirmed_bookings) : '—'}
                    hint="Revenue per active booking"
                />
            </dl>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <BookingsTrendChart
                        daily={daily}
                        days={days}
                        actions={<SegmentedControl label="Time range" options={RANGES} value={days} onChange={setDays} />}
                    />
                </div>
                <CategoryRevenueChart rows={revenue_by_category} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <TopEventsChart events={top_events} />
                <CapacityWatch items={upcoming_capacity} onAddSeats={onAddSeats} />
            </div>
        </div>
    )
}

function OverviewSkeleton() {
    return (
        <div className="space-y-6" aria-busy aria-label="Loading dashboard">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} className="h-24 rounded-card" />
                ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
                <Skeleton className="h-96 rounded-card lg:col-span-2" />
                <Skeleton className="h-96 rounded-card" />
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
                <Skeleton className="h-80 rounded-card" />
                <Skeleton className="h-80 rounded-card" />
            </div>
        </div>
    )
}