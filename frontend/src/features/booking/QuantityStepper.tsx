import { Minus, Plus } from 'lucide-react'

interface QuantityStepperProps {
    value: number
    min?: number
    max: number
    onChange: (value: number) => void
    disabled?: boolean
}

export function QuantityStepper({ value, min = 1, max, onChange, disabled }: QuantityStepperProps) {
    const button =
        'grid size-11 place-items-center rounded-xl border border-border bg-white/5 text-foreground transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40'
    return (
        <div className="flex items-center gap-4" role="group" aria-label="Number of tickets">
            <button
                type="button"
                className={button}
                aria-label="Decrease tickets"
                disabled={disabled || value <= min}
                onClick={() => onChange(value - 1)}
            >
                <Minus className="size-4" aria-hidden />
            </button>
            <output aria-live="polite" className="w-12 text-center font-display text-3xl font-extrabold tabular-nums">
                {value}
            </output>
            <button
                type="button"
                className={button}
                aria-label="Increase tickets"
                disabled={disabled || value >= max}
                onClick={() => onChange(value + 1)}
            >
                <Plus className="size-4" aria-hidden />
            </button>
        </div>
    )
}