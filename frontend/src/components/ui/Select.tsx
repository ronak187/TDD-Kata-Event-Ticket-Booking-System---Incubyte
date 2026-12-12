import { forwardRef, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
    { className, children, ...props },
    ref,
) {
    return (
        <div className="relative">
            <select
                ref={ref}
                className={cn(
                    'h-11 w-full appearance-none rounded-xl border border-border bg-black/30 pl-3.5 pr-10 text-sm text-foreground',
                    'transition focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/20',
                    '[&_option]:bg-[#141826]',
                    className,
                )}
                {...props}
            >
                {children}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        </div>
    )
})