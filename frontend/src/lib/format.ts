const LOCALE = import.meta.env.VITE_LOCALE ?? 'en-IN'
const CURRENCY = import.meta.env.VITE_CURRENCY ?? 'INR'

export function formatMoney(amount: number): string {
    return new Intl.NumberFormat(LOCALE, {
        style: 'currency',
        currency: CURRENCY,
        minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount)
}

/** Shown in the viewer's own timezone, e.g. "1 May 2040, 6:00 pm". */
export function formatDateTime(iso: string): string {
    return new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

/** "in 3 days", "2 hours ago", "tomorrow"; `now` is injectable for tests. */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
    const diff = new Date(iso).getTime() - now.getTime()
    const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' })
    const minute = 60_000
    const hour = 60 * minute
    const day = 24 * hour
    if (Math.abs(diff) < hour) return rtf.format(Math.round(diff / minute), 'minute')
    if (Math.abs(diff) < day) return rtf.format(Math.round(diff / hour), 'hour')
    return rtf.format(Math.round(diff / day), 'day')
}

/** "Asha Rao" -> "AR", "madonna" -> "M". */
export function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return '?'
    const first = parts[0][0]
    const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
    return (first + last).toUpperCase()
}

/** { month: "MAY", day: "1" } for the date badge on event covers. */
export function formatDateBadge(iso: string): { month: string; day: string } {
    const date = new Date(iso)
    return {
        month: new Intl.DateTimeFormat(LOCALE, { month: 'short' }).format(date).toUpperCase(),
        day: new Intl.DateTimeFormat(LOCALE, { day: 'numeric' }).format(date),
    }
}

export function getGreeting(now: Date = new Date()): string {
    const hour = now.getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
}

/** "₹1.2K" / "₹3.4L": short money for chart axes and KPI hints. */
export function formatCompactMoney(amount: number): string {
    return new Intl.NumberFormat(LOCALE, {
        style: 'currency',
        currency: CURRENCY,
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(amount)
}

export function formatPercent(fraction: number): string {
    return new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 0 }).format(fraction)
}

/** "2027-01-05" -> "5 Jan". Built from the parts so the timezone can never shift the day. */
export function formatDayLabel(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number)
    return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' }).format(new Date(year, month - 1, day))
}