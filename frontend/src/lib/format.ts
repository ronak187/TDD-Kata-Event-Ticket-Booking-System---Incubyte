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