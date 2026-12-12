import type { ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

const variants = {
    // Gold is reserved for the main action on a screen.
    primary:
        'bg-linear-to-b from-accent-300 to-accent-500 text-[#1b1407] shadow-gold hover:brightness-110 active:brightness-95',
    brand: 'bg-brand-600 text-white hover:bg-brand-500',
    secondary: 'glass text-foreground hover:bg-white/10',
    ghost: 'text-foreground hover:bg-white/10',
    danger: 'border border-danger/40 bg-danger/15 text-danger hover:bg-danger/25',
}

const sizes = {
    sm: 'h-8 px-3 text-sm',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-6 text-base',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: keyof typeof variants
    size?: keyof typeof sizes
    loading?: boolean
}

export function Button({
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled,
    className,
    children,
    type = 'button',
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={cn(
                'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition',
                'disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none',
                variants[variant],
                sizes[size],
                className,
            )}
            {...props}
        >
            {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {children}
        </button>
    )
}