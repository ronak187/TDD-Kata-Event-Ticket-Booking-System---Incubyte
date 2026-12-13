import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { CategoryRevenue } from '@/api/types'
import { formatCompactMoney, formatMoney, formatPercent } from '@/lib/format'
import { ChartCard, ChartEmpty } from './ChartCard'
import { ChartTooltip } from './ChartTooltip'
import { categoryColor } from './chartTheme'

export function CategoryRevenueChart({ rows }: { rows: CategoryRevenue[] }) {
    const total = rows.reduce((sum, row) => sum + row.revenue, 0)
    const hasData = total > 0

    return (
        <ChartCard title="Revenue by category" subtitle="All active bookings">
            {hasData ? (
                <div className="space-y-5">
                    <div
                        role="img"
                        aria-label={`Donut chart of revenue by category, ${formatMoney(total)} in total`}
                        className="relative mx-auto h-52 max-w-[13rem]"
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={rows} dataKey="revenue" nameKey="category" innerRadius="64%" outerRadius="94%" paddingAngle={3} stroke="none">
                                    {rows.map((row) => (
                                        <Cell key={row.category} fill={categoryColor(row.category)} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    content={
                                        <ChartTooltip format={(entry) => `${String(entry.name)}: ${formatMoney(Number(entry.value))}`} />
                                    }
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                            <div>
                                <p className="text-[11px] uppercase tracking-widest text-muted">Total</p>
                                <p className="font-display text-xl font-extrabold">{formatCompactMoney(total)}</p>
                            </div>
                        </div>
                    </div>

                    <ul className="space-y-2.5 text-sm">
                        {rows.map((row) => (
                            <li key={row.category} className="flex items-center gap-3">
                                <span className="size-2.5 rounded-full" style={{ background: categoryColor(row.category) }} aria-hidden />
                                <span className="flex-1 capitalize">{row.category}</span>
                                <span className="text-muted">{formatPercent(row.revenue / total)}</span>
                                <span className="w-20 text-right font-semibold">{formatCompactMoney(row.revenue)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : (
                <ChartEmpty message="Revenue by category appears once bookings come in." />
            )}
        </ChartCard>
    )
}