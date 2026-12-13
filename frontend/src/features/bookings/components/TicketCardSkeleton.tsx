import { Skeleton } from '@/components/ui/Skeleton'

export function TicketCardSkeleton() {
    return (
        <div aria-hidden className="glass flex flex-col overflow-hidden rounded-card md:flex-row">
            <div className="flex-1 space-y-4 p-6 md:pl-8">
                <Skeleton className="h-6 w-28" />
                <Skeleton className="h-7 w-2/3" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
            </div>
            <div className="space-y-4 border-t border-dashed border-white/15 p-6 md:w-64 md:border-l md:border-t-0">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
        </div>
    )
}