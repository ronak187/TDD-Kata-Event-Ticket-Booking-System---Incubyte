import * as RadixDialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

interface DrawerProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    description: string
    children: ReactNode
    /** Pinned to the bottom, so actions stay visible while the form scrolls. */
    footer?: ReactNode
}

/** A side sheet built on the same accessible dialog primitive: focus trap, Escape to close. */
export function Drawer({ open, onOpenChange, title, description, children, footer }: DrawerProps) {
    return (
        <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
            <RadixDialog.Portal>
                <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
                <RadixDialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl animate-slide-in flex-col border-l border-border bg-surface-elevated shadow-pop">
                    <div className="relative border-b border-border px-6 py-5">
                        <RadixDialog.Title className="font-display text-xl font-bold">{title}</RadixDialog.Title>
                        <RadixDialog.Description className="mt-1 pr-10 text-sm text-muted">{description}</RadixDialog.Description>
                        <RadixDialog.Close
                            aria-label="Close"
                            className="absolute right-4 top-4 grid size-9 place-items-center rounded-lg text-muted transition hover:bg-white/10 hover:text-foreground"
                        >
                            <X className="size-4" aria-hidden />
                        </RadixDialog.Close>
                    </div>
                    <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
                    {footer && <div className="flex gap-3 border-t border-border px-6 py-4">{footer}</div>}
                </RadixDialog.Content>
            </RadixDialog.Portal>
        </RadixDialog.Root>
    )
}