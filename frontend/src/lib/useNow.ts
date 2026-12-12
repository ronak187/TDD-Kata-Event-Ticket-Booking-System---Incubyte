import { useEffect, useState } from 'react'

/** Re-renders on an interval so "started" and "sold out" states stay live while the page is open. */
export function useNow(intervalMs = 30_000): Date {
    const [now, setNow] = useState(() => new Date())
    useEffect(() => {
        const id = window.setInterval(() => setNow(new Date()), intervalMs)
        return () => window.clearInterval(id)
    }, [intervalMs])
    return now
}