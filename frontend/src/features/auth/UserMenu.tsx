import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { LogOut } from 'lucide-react'
import { cn } from '@/lib/cn'
import { getInitials } from '@/lib/format'
import { useAuth } from './auth-context'

export function UserMenu() {
    const { user, logout } = useAuth()
    if (!user) return null

    const isAdmin = user.role === 'admin'

    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
                <button
                    aria-label="Open account menu"
                    className="grid size-10 place-items-center rounded-full bg-linear-to-br from-accent-300 to-accent-600 text-sm font-bold text-[#1b1407] shadow-gold transition hover:brightness-110"
                >
                    {getInitials(user.name)}
                </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    align="end"
                    sideOffset={10}
                    className="glass z-50 w-64 animate-fade-up rounded-2xl bg-surface-elevated/95 p-2 shadow-pop"
                >
                    <div className="px-3 py-2.5">
                        <p className="truncate font-semibold">{user.name}</p>
                        <p className="truncate text-sm text-muted">{user.email}</p>
                        <span
                            className={cn(
                                'mt-2 inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
                                isAdmin
                                    ? 'border-accent-500/40 bg-accent-500/10 text-accent-300'
                                    : 'border-border text-muted',
                            )}
                        >
                            {user.role}
                        </span>
                    </div>
                    <DropdownMenu.Separator className="my-1 h-px bg-border" />
                    <DropdownMenu.Item
                        onSelect={() => logout()}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm outline-none data-[highlighted]:bg-white/10"
                    >
                        <LogOut className="size-4" aria-hidden />
                        Sign out
                    </DropdownMenu.Item>
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    )
}