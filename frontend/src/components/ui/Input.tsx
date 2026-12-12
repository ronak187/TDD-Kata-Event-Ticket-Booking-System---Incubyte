import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    invalid?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
    { invalid = false, className, ...props },
    ref,
) {
    return (
        <input
            ref={ref}
            aria-invalid={invalid || undefined}
            className={cn(
                'h-11 w-full rounded-xl border border-border bg-black/30 px-3.5 text-sm text-foreground',
                'placeholder:text-muted/70 transition focus:outline-none focus:ring-4 disabled:opacity-60',
                invalid
                    ? 'border-danger/70 focus:border-danger focus:ring-danger/20'
                    : 'focus:border-brand-400 focus:ring-brand-500/20',
                className,
            )}
            {...props}
        />
    )
})