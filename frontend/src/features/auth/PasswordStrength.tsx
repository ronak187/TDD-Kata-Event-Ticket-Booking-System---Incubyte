import { getPasswordStrength } from '@/lib/passwordStrength'
import { cn } from '@/lib/cn'

const colors = ['', 'bg-danger', 'bg-warning', 'bg-brand-400', 'bg-success']

export function PasswordStrength({ value }: { value: string }) {
    const { score, label } = getPasswordStrength(value)
    if (score === 0) return null
    return (
        <div className="mt-2" aria-live="polite">
            <div className="flex gap-1.5" aria-hidden>
                {[1, 2, 3, 4].map((step) => (
                    <span
                        key={step}
                        className={cn('h-1 flex-1 rounded-full bg-white/10 transition-colors', step <= score && colors[score])}
                    />
                ))}
            </div>
            <p className="mt-1 text-xs text-muted">Password strength: {label}</p>
        </div>
    )
}