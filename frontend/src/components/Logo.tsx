import { Ticket } from 'lucide-react'
import { cn } from '@/lib/cn'

export function Logo({ className }: { className?: string }) {
    return (
        <span className={cn('inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight', className)}>
            <span className="grid size-9 place-items-center rounded-xl bg-linear-to-br from-brand-500 to-accent-500 text-white shadow-md">
                <Ticket className="size-5" aria-hidden />
            </span>
            Eventide
        </span>
    )
}