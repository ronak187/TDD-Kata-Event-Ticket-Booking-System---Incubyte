import { useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { Select } from '@/components/ui/Select'
import { TextField } from '@/components/ui/TextField'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/format'
import {
    CATEGORIES, SORT_OPTIONS, hasActiveFilters,
    type EventFilters, type FilterErrors, type SortKey,
} from '../filters'

interface FilterBarProps {
    draft: EventFilters
    applied: EventFilters
    errors: FilterErrors
    sort: SortKey
    onChange: (changes: Partial<EventFilters>) => void
    onSortChange: (sort: SortKey) => void
    onClear: () => void
}

function chipClass(active: boolean) {
    return cn(
        'rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition',
        active
            ? 'border-accent-500/60 bg-accent-500/15 text-accent-300'
            : 'border-border text-muted hover:border-white/25 hover:text-foreground',
    )
}

export function FilterBar({ draft, applied, errors, sort, onChange, onSortChange, onClear }: FilterBarProps) {
    const [open, setOpen] = useState(false)

    // Anything beyond name and category lives in the expandable panel.
    const advancedCount = [draft.venue, draft.dateFrom, draft.dateTo, draft.minPrice, draft.maxPrice].filter(
        (value) => value.trim(),
    ).length

    const activeChips = [
        applied.venue && { label: `Venue: ${applied.venue}`, clear: { venue: '' } },
        applied.dateFrom && { label: `From ${applied.dateFrom}`, clear: { dateFrom: '' } },
        applied.dateTo && { label: `Until ${applied.dateTo}`, clear: { dateTo: '' } },
        applied.minPrice && { label: `Min ${formatMoney(Number(applied.minPrice))}`, clear: { minPrice: '' } },
        applied.maxPrice && { label: `Max ${formatMoney(Number(applied.maxPrice))}`, clear: { maxPrice: '' } },
    ].filter(Boolean) as { label: string; clear: Partial<EventFilters> }[]

    return (
        <section aria-label="Filter events" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-1 flex-wrap items-center gap-2" role="group" aria-label="Category">
                    <button
                        type="button"
                        aria-pressed={draft.category === ''}
                        onClick={() => onChange({ category: '' })}
                        className={chipClass(draft.category === '')}
                    >
                        All
                    </button>
                    {CATEGORIES.map((category) => (
                        <button
                            key={category}
                            type="button"
                            aria-pressed={draft.category === category}
                            onClick={() => onChange({ category: draft.category === category ? '' : category })}
                            className={chipClass(draft.category === category)}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => setOpen((current) => !current)}
                    aria-expanded={open}
                    aria-controls="more-filters"
                    className={cn(chipClass(open || advancedCount > 0), 'inline-flex items-center gap-2 normal-case')}
                >
                    <SlidersHorizontal className="size-4" aria-hidden />
                    Filters
                    {advancedCount > 0 && (
                        <span className="grid size-5 place-items-center rounded-full bg-accent-500 text-[11px] font-bold text-[#1b1407]">
                            {advancedCount}
                        </span>
                    )}
                </button>

                <div className="w-full sm:w-52">
                    <Select aria-label="Sort events" value={sort} onChange={(event) => onSortChange(event.target.value as SortKey)}>
                        {SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </Select>
                </div>
            </div>

            {open && (
                <div id="more-filters" className="glass animate-fade-up grid gap-4 rounded-card p-5 sm:grid-cols-2 lg:grid-cols-5">
                    <TextField
                        label="Venue"
                        placeholder="e.g. Arena"
                        value={draft.venue}
                        onChange={(event) => onChange({ venue: event.target.value })}
                        className="lg:col-span-1"
                    />
                    <TextField
                        label="From date"
                        type="date"
                        value={draft.dateFrom}
                        onChange={(event) => onChange({ dateFrom: event.target.value })}
                    />
                    <TextField
                        label="To date"
                        type="date"
                        value={draft.dateTo}
                        error={errors.dates}
                        onChange={(event) => onChange({ dateTo: event.target.value })}
                    />
                    <TextField
                        label="Min price"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        placeholder="0"
                        value={draft.minPrice}
                        onChange={(event) => onChange({ minPrice: event.target.value })}
                    />
                    <TextField
                        label="Max price"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        placeholder="Any"
                        value={draft.maxPrice}
                        error={errors.prices}
                        onChange={(event) => onChange({ maxPrice: event.target.value })}
                    />
                </div>
            )}

            {(activeChips.length > 0 || hasActiveFilters(applied)) && (
                <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
                    {activeChips.map((chip) => (
                        <button
                            key={chip.label}
                            type="button"
                            onClick={() => onChange(chip.clear)}
                            aria-label={`Remove filter ${chip.label}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/5 py-1 pl-3 pr-2 text-xs text-foreground transition hover:bg-white/10"
                        >
                            {chip.label}
                            <X className="size-3.5 text-muted" aria-hidden />
                        </button>
                    ))}
                    <button type="button" onClick={onClear} className="text-xs font-semibold text-accent-400 hover:underline">
                        Clear all
                    </button>
                </div>
            )}
        </section>
    )
}