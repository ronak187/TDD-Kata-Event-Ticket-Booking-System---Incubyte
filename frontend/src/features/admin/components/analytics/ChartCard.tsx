import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface ChartCardProps {
    title: string
    subtitle?: string
    actions?: ReactNode
    children: ReactNode
    className?: string
}

export function ChartCard({ title, subtitle, actions, children, className }: ChartCardProps) {
    return (
        <section className={cn('glass rounded-card p-5 sm:p-6', className)}>
            <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-base font-bold">{title}</h2>
                    {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
                </div>
                {actions}
            </header>
            {children}
        </section>
    )
}

export function ChartEmpty({ message }: { message: string }) {
    return (
        <div className="grid h-48 place-items-center rounded-xl border border-dashed border-border text-center text-sm text-muted">
            <p className="max-w-xs px-4">{message}</p>
        </div>
    )
}