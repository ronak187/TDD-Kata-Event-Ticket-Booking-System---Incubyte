import { Skeleton } from '@/components/ui/Skeleton'

export function EventCardSkeleton() {
    return (
        <div className="glass overflow-hidden rounded-card" aria-hidden>
            <Skeleton className="h-40 rounded-none" />
            <div className="space-y-4 p-5">
                <Skeleton className="h-6 w-3/4" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-2/3" />
                </div>
                <div className="flex justify-between pt-2">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-5 w-24" />
                </div>
                <Skeleton className="h-12 w-full" />
            </div>
        </div>
    )
}