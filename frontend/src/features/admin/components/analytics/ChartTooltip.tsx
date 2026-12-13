interface TooltipEntry {
    name?: string | number
    value?: string | number
    color?: string
}

interface ChartTooltipProps {
    /** Injected by the chart library. */
    active?: boolean
    payload?: readonly TooltipEntry[]
    label?: string | number
    title?: (label: string | number | undefined) => string
    format: (entry: TooltipEntry) => string
}

export function ChartTooltip({ active, payload, label, title, format }: ChartTooltipProps) {
    if (!active || !payload?.length) return null
    return (
        <div className="glass rounded-xl bg-surface-elevated/95 px-3.5 py-2.5 text-sm shadow-pop">
            {(title || label !== undefined) && (
                <p className="mb-1 text-xs text-muted">{title ? title(label) : label}</p>
            )}
            {payload.map((entry, index) => (
                <p key={index} className="flex items-center gap-2 font-semibold">
                    {entry.color && <span className="size-2 rounded-full" style={{ background: entry.color }} aria-hidden />}
                    {format(entry)}
                </p>
            ))}
        </div>
    )
}