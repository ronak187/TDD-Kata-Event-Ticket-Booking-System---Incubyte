import { AlertCircle } from 'lucide-react'

export function FormAlert({ message }: { message: string | null }) {
    if (!message) return null
    return (
        <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-3 text-sm text-danger"
        >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{message}</span>
        </div>
    )
}