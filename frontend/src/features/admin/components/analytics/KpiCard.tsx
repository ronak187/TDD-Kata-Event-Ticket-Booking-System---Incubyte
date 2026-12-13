import type { LucideIcon } from 'lucide-react'

interface KpiCardProps {
    icon: LucideIcon
    label: string
    value: string
    hint?: string
}

export function KpiCard({ icon: Icon, label, value, hint }: KpiCardProps) {
    return (
        <div className="glass flex items-start gap-4 rounded-card p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-accent-500/30 bg-accent-500/10 text-accent-400">
                <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="truncate font-display text-2xl font-extrabold">{value}</dd>
                {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
            </div>
        </div>
    )
}