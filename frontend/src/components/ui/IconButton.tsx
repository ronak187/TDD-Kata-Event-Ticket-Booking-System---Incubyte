import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    /** Required: icon-only buttons need a name for screen readers and tooltips. */
    label: string
    tone?: 'default' | 'danger'
}

export function IconButton({ label, tone = 'default', className, children, ...props }: IconButtonProps) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            className={cn(
                'grid size-9 place-items-center rounded-lg text-muted transition hover:bg-white/10 hover:text-foreground',
                tone === 'danger' && 'hover:bg-danger/15 hover:text-danger',
                className,
            )}
            {...props}
        >
            {children}
        </button>
    )
}