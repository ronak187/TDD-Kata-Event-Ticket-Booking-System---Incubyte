import * as RadixDialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

interface DialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    description: string
    children: ReactNode
}

/** Accessible modal: focus is trapped, Escape closes it, and the page behind is inert. */
export function Dialog({ open, onOpenChange, title, description, children }: DialogProps) {
    return (
        <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
            <RadixDialog.Portal>
                <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
                <RadixDialog.Content className="glass fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 animate-fade-up overflow-y-auto rounded-3xl bg-surface-elevated/95 p-6 shadow-pop sm:p-7">
                    <RadixDialog.Title className="font-display text-xl font-bold">{title}</RadixDialog.Title>
                    <RadixDialog.Description className="mt-1 text-sm text-muted">{description}</RadixDialog.Description>
                    <RadixDialog.Close
                        aria-label="Close"
                        className="absolute right-4 top-4 grid size-9 place-items-center rounded-lg text-muted transition hover:bg-white/10 hover:text-foreground"
                    >
                        <X className="size-4" aria-hidden />
                    </RadixDialog.Close>
                    <div className="mt-5">{children}</div>
                </RadixDialog.Content>
            </RadixDialog.Portal>
        </RadixDialog.Root>
    )
}