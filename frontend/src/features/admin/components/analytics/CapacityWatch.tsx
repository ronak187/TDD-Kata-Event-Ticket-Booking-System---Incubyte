import { Armchair } from 'lucide-react'
import type { CapacityItem } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { formatDateTime, formatPercent } from '@/lib/format'
import { ChartCard, ChartEmpty } from './ChartCard'

const ALMOST_FULL = 0.8

interface CapacityWatchProps {
    items: CapacityItem[]
    onAddSeats: (eventId: number) => void
}

export function CapacityWatch({ items, onAddSeats }: CapacityWatchProps) {
    return (
        <ChartCard title="Capacity watch" subtitle="Upcoming events by how full they are">
            {items.length === 0 ? (
                <ChartEmpty message="No upcoming events to track yet." />
            ) : (
                <ul className="space-y-5">
                    {items.map((item) => {
                        const soldOut = item.seats_available === 0
                        const almostFull = !soldOut && item.fill_rate >= ALMOST_FULL
                        return (
                            <li key={item.id}>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">{item.name}</p>
                                        <p className="text-xs text-muted">{formatDateTime(item.starts_at)}</p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        {soldOut && <span className="rounded-full border border-danger/40 bg-danger/10 px-2 py-0.5 text-[11px] font-semibold text-danger">Sold out</span>}
                                        {almostFull && <span className="rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-[11px] font-semibold text-warning">Almost full</span>}
                                        {(soldOut || almostFull) && (
                                            <Button variant="secondary" size="sm" onClick={() => onAddSeats(item.id)} aria-label={`Add seats to ${item.name}`}>
                                                <Armchair className="size-3.5" aria-hidden /> Add seats
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                <div
                                    role="progressbar"
                                    aria-label={`${item.name} is ${formatPercent(item.fill_rate)} full`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={Math.round(item.fill_rate * 100)}
                                    className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-white/[0.07]"
                                >
                                    <div
                                        className={cn(
                                            'h-full rounded-full transition-[width] duration-700',
                                            soldOut ? 'bg-danger' : almostFull ? 'bg-warning' : 'bg-linear-to-r from-brand-500 to-accent-400',
                                        )}
                                        style={{ width: `${Math.max(item.fill_rate * 100, item.tickets_sold > 0 ? 3 : 0)}%` }}
                                    />
                                </div>
                                <p className="mt-1.5 text-xs text-muted">
                                    {item.tickets_sold.toLocaleString()} of {item.capacity.toLocaleString()} seats sold ·{' '}
                                    {formatPercent(item.fill_rate)}
                                </p>
                            </li>
                        )
                    })}
                </ul>
            )}
        </ChartCard>
    )
}