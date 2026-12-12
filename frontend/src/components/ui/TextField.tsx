import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Input } from './Input'

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string
    error?: string
    hint?: string
    /** Rendered inside the input, on the right (e.g. a show/hide button). */
    trailing?: ReactNode
}

/** Label + input + error/hint, wired together for screen readers. */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
    { label, error, hint, trailing, className, id, ...props },
    ref,
) {
    const autoId = useId()
    const inputId = id ?? autoId
    const descriptionId = `${inputId}-description`
    const hasDescription = Boolean(error || hint)

    return (
        <div className={className}>
            <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-foreground/90">
                {label}
            </label>
            <div className="relative">
                <Input
                    ref={ref}
                    id={inputId}
                    invalid={Boolean(error)}
                    aria-describedby={hasDescription ? descriptionId : undefined}
                    className={cn(trailing && 'pr-11')}
                    {...props}
                />
                {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
            </div>
            {error ? (
                <p id={descriptionId} role="alert" className="mt-1.5 text-sm text-danger">
                    {error}
                </p>
            ) : hint ? (
                <p id={descriptionId} className="mt-1.5 text-xs text-muted">
                    {hint}
                </p>
            ) : null}
        </div>
    )
})