import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TopEvent } from '@/api/types'
import { formatMoney } from '@/lib/format'
import { ChartCard, ChartEmpty } from './ChartCard'
import { ChartTooltip } from './ChartTooltip'
import { axisTick, categoryColor, CHART } from './chartTheme'

const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

export function TopEventsChart({ events }: { events: TopEvent[] }) {
    const rows = events.map((event) => ({ ...event, label: truncate(event.name, 20) }))

    return (
        <ChartCard title="Top events" subtitle="By tickets sold (active bookings)">
            {rows.length > 0 ? (
                <div
                    role="img"
                    aria-label={`Bar chart of the top events by tickets sold. First: ${rows[0].name}, ${rows[0].tickets_sold} tickets`}
                    style={{ height: rows.length * 46 + 12 }}
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
                            <CartesianGrid horizontal={false} stroke={CHART.grid} />
                            <XAxis type="number" hide allowDecimals={false} />
                            <YAxis
                                type="category"
                                dataKey="label"
                                width={132}
                                tick={{ ...axisTick, fill: CHART.label }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <Tooltip
                                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                                content={
                                    <ChartTooltip
                                        title={(label) => String(label ?? '')}
                                        format={(entry) => `${entry.value} tickets`}
                                    />
                                }
                            />
                            <Bar dataKey="tickets_sold" radius={[0, 8, 8, 0]} barSize={20}>
                                {rows.map((row) => (
                                    <Cell key={row.id} fill={categoryColor(row.category)} />
                                ))}
                                <LabelList dataKey="tickets_sold" position="right" fill={CHART.label} fontSize={12} />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <ChartEmpty message="Your best sellers will show up here after the first bookings." />
            )}
            {rows.length > 0 && (
                <p className="mt-4 text-xs text-muted">
                    Best seller earned {formatMoney(rows[0].revenue)} from {rows[0].tickets_sold} tickets.
                </p>
            )}
        </ChartCard>
    )
}