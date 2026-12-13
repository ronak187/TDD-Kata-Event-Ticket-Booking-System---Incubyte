const pad = (value: number) => String(value).padStart(2, '0')

/** ISO string -> value for <input type="datetime-local"> in the viewer's own timezone. */
export function toLocalInputValue(iso: string): string {
    const date = new Date(iso)
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** datetime-local value -> timezone-aware ISO string, which is what the backend requires. */
export function fromLocalInputValue(value: string): string {
    return new Date(value).toISOString()
}

/** Tomorrow at 7 pm local time: a sensible starting point for a new event. */
export function defaultStartValue(now: Date = new Date()): string {
    const date = new Date(now)
    date.setDate(date.getDate() + 1)
    date.setHours(19, 0, 0, 0)
    return toLocalInputValue(date.toISOString())
}