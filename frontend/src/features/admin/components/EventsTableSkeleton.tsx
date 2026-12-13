import { Skeleton } from '@/components/ui/Skeleton'

export function EventsTableSkeleton() {
    return (
        <div aria-hidden className="glass divide-y divide-border overflow-hidden rounded-card">
            {Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="flex items-center gap-6 px-5 py-4">
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-3 w-1/5" />
                    </div>
                    <Skeleton className="hidden h-4 w-24 sm:block" />
                    <Skeleton className="hidden h-4 w-28 md:block" />
                    <Skeleton className="h-8 w-24" />
                </div>
            ))}
        </div>
    )
}