import { cn } from '@/lib/cn'

interface SegmentedControlProps<T extends string | number> {
    label: string
    options: { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
}

export function SegmentedControl<T extends string | number>({ label, options, value, onChange }: SegmentedControlProps<T>) {
    return (
        <div role="group" aria-label={label} className="inline-flex rounded-xl border border-border bg-black/20 p-1">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                        option.value === value ? 'bg-white/10 text-foreground shadow-sm' : 'text-muted hover:text-foreground',
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    )
}