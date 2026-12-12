import { Ticket } from 'lucide-react'
import { cn } from '@/lib/cn'

interface LogoProps {
    className?: string
    /** Icon only, for tight spaces. */
    compact?: boolean
}

export function Logo({ className, compact = false }: LogoProps) {
    return (
        <span className={cn('inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight', className)}>
            <span className="grid size-9 place-items-center rounded-xl bg-linear-to-br from-accent-300 to-accent-600 text-[#1b1407] shadow-gold">
                <Ticket className="size-5" aria-hidden />
            </span>
            {compact ? <span className="sr-only">Eventide</span> : <span>Eventide</span>}
        </span>
    )
}