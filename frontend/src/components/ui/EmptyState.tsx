import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
    icon: LucideIcon
    title: string
    description: string
    action?: ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: Props) {
    return (
        <div className="glass animate-fade-up mx-auto flex max-w-md flex-col items-center rounded-card px-8 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-2xl border border-accent-500/30 bg-accent-500/10 text-accent-400">
                <Icon className="size-7" aria-hidden />
            </span>
            <h2 className="mt-5 text-xl font-bold">{title}</h2>
            <p className="mt-2 text-sm text-muted">{description}</p>
            {action && <div className="mt-6">{action}</div>}
        </div>
    )
}