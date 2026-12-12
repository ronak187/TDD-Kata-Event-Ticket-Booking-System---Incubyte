const BARS = [40, 70, 55, 90, 35, 80, 60, 100, 45, 75, 50, 85, 65, 95, 40, 70, 55, 90, 35, 80, 60, 45]

/** A decorative sample ticket for the auth screens. Not real data. */
export function TicketMock() {
    return (
        <div aria-hidden className="glass animate-float relative w-full max-w-sm rounded-2xl p-5 shadow-pop">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-400">Admit two</p>
                    <p className="mt-1 font-display text-lg font-bold">Neon Skyline Live</p>
                    <p className="text-sm text-muted">Arena Hall · Fri, 8:00 pm</p>
                </div>
                <span className="rounded-full border border-accent-500/40 bg-accent-500/10 px-2.5 py-1 text-xs font-semibold text-accent-300">
                    Confirmed
                </span>
            </div>
            <div className="relative my-4 border-t border-dashed border-white/15">
                <span className="absolute -left-8 -top-2.5 size-5 rounded-full bg-background" />
                <span className="absolute -right-8 -top-2.5 size-5 rounded-full bg-background" />
            </div>
            <div className="flex h-10 items-end gap-[3px]">
                {BARS.map((height, index) => (
                    <span key={index} style={{ height: `${height}%` }} className="w-[3px] rounded-full bg-foreground/70" />
                ))}
            </div>
        </div>
    )
}