import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DailyPoint } from '@/api/types'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { formatCompactMoney, formatDayLabel, formatMoney } from '@/lib/format'
import { ChartCard, ChartEmpty } from './ChartCard'
import { ChartTooltip } from './ChartTooltip'
import { axisTick, CHART } from './chartTheme'

type Metric = 'tickets' | 'bookings' | 'revenue'

const METRICS: { value: Metric; label: string; noun: string }[] = [
    { value: 'tickets', label: 'Tickets', noun: 'tickets sold' },
    { value: 'bookings', label: 'Bookings', noun: 'bookings' },
    { value: 'revenue', label: 'Revenue', noun: 'in revenue' },
]

interface BookingsTrendChartProps {
    daily: DailyPoint[]
    days: number
    actions: React.ReactNode
}

export function BookingsTrendChart({ daily, days, actions }: BookingsTrendChartProps) {
    const [metric, setMetric] = useState<Metric>('tickets')
    const noun = METRICS.find((item) => item.value === metric)!.noun
    const total = useMemo(() => daily.reduce((sum, point) => sum + point[metric], 0), [daily, metric])
    const hasData = daily.some((point) => point.bookings > 0)

    const formatValue = (value: number) => (metric === 'revenue' ? formatMoney(value) : value.toLocaleString())
    const summary = `${metric === 'revenue' ? formatMoney(total) : total.toLocaleString()} ${noun} in the last ${days} days`

    return (
        <ChartCard
            title="Bookings over time"
            subtitle={`${summary} (active bookings, by booking date)`}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <SegmentedControl label="Metric" options={METRICS} value={metric} onChange={setMetric} />
                    {actions}
                </div>
            }
        >
            {hasData ? (
                <div role="img" aria-label={`Area chart of ${summary}`} className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={CHART.gold} stopOpacity={0.45} />
                                    <stop offset="100%" stopColor={CHART.gold} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid stroke={CHART.grid} vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickFormatter={formatDayLabel}
                                tick={axisTick}
                                tickLine={false}
                                axisLine={false}
                                minTickGap={28}
                            />
                            <YAxis
                                tick={axisTick}
                                tickLine={false}
                                axisLine={false}
                                allowDecimals={false}
                                width={52}
                                tickFormatter={(value: number) => (metric === 'revenue' ? formatCompactMoney(value) : String(value))}
                            />
                            <Tooltip
                                cursor={{ stroke: 'rgba(255,255,255,0.18)' }}
                                content={
                                    <ChartTooltip
                                        title={(label) => (typeof label === 'string' ? formatDayLabel(label) : '')}
                                        format={(entry) => `${formatValue(Number(entry.value))} ${noun}`}
                                    />
                                }
                            />
                            <Area
                                type="monotone"
                                dataKey={metric}
                                stroke={CHART.gold}
                                strokeWidth={2.5}
                                fill="url(#trend-fill)"
                                dot={false}
                                activeDot={{ r: 5, fill: CHART.goldLight, stroke: CHART.gold }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <ChartEmpty message={`No bookings in the last ${days} days yet. They will appear here as people book.`} />
            )}
        </ChartCard>
    )
}