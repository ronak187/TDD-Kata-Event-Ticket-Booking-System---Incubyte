import { cn } from '@/lib/cn'

/** Purely decorative stage lighting: glows, a faint grid and a vignette. */
export function SpotlightBackdrop({ className }: { className?: string }) {
    return (
        <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
            <div className="absolute -top-40 left-1/2 h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-brand-500/25 blur-[120px]" />
            <div className="absolute -bottom-32 -right-24 h-[420px] w-[420px] rounded-full bg-accent-500/15 blur-[110px]" />
            <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgb(0_0_0/0.65)_100%)]" />
        </div>
    )
}