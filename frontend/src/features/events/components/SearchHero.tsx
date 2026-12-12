import { Loader2, Search, X } from 'lucide-react'
import { SpotlightBackdrop } from '@/components/decor/SpotlightBackdrop'
import { getGreeting } from '@/lib/format'

interface SearchHeroProps {
    firstName: string
    value: string
    onChange: (value: string) => void
    searching: boolean
}

export function SearchHero({ firstName, value, onChange, searching }: SearchHeroProps) {
    return (
        <section className="glass relative overflow-hidden rounded-3xl px-6 py-10 sm:px-10 sm:py-14">
            <SpotlightBackdrop />
            <div className="relative max-w-2xl">
                <p className="text-sm font-medium text-accent-400">
                    {getGreeting()}, {firstName}
                </p>
                <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-5xl">
                    Find your next <span className="text-gold-gradient">unforgettable night</span>
                </h1>
                <p className="mt-3 max-w-xl text-muted">
                    Concerts, conferences, sports and theatre. Pick your event and lock in your seats.
                </p>

                <div className="relative mt-7">
                    <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
                    <input
                        type="search"
                        value={value}
                        onChange={(event) => onChange(event.target.value)}
                        placeholder="Search events by name"
                        aria-label="Search events by name"
                        className="h-14 w-full rounded-2xl border border-white/10 bg-black/40 pl-12 pr-24 text-base text-foreground backdrop-blur placeholder:text-muted/70 transition focus:border-accent-500/60 focus:outline-none focus:ring-4 focus:ring-accent-500/15 [&::-webkit-search-cancel-button]:hidden"
                    />
                    <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1">
                        {searching && <Loader2 className="size-4 animate-spin text-muted" aria-label="Searching" />}
                        {value && (
                            <button
                                type="button"
                                onClick={() => onChange('')}
                                aria-label="Clear search"
                                className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-white/10 hover:text-foreground"
                            >
                                <X className="size-4" aria-hidden />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </section>
    )
}